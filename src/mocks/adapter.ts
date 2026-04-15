import type {
  AxiosAdapter,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

export interface MockRequest {
  method: string;
  pathname: string;
  query: URLSearchParams;
  headers: Record<string, string>;
  body: unknown;
  params: Record<string, string>;
}

export interface MockResult {
  status: number;
  data?: unknown;
}

export type MockHandler = (req: MockRequest) => Promise<MockResult> | MockResult;

interface RouteDef {
  method: string;
  pattern: RegExp;
  paramNames: string[];
  handler: MockHandler;
}

const routes: RouteDef[] = [];

export function registerRoute(
  method: string,
  path: string,
  handler: MockHandler
): void {
  const paramNames: string[] = [];
  const pattern = new RegExp(
    "^" +
      path.replace(/:([A-Za-z0-9_]+)/g, (_m, name) => {
        paramNames.push(name);
        return "([^/]+)";
      }) +
      "/?$"
  );
  routes.push({ method: method.toUpperCase(), pattern, paramNames, handler });
}

function normalizeHeaders(
  input: InternalAxiosRequestConfig["headers"]
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input) return out;
  const raw =
    typeof (input as { toJSON?: () => object }).toJSON === "function"
      ? (input as { toJSON: () => object }).toJSON()
      : input;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v == null) continue;
    out[k.toLowerCase()] = String(v);
  }
  return out;
}

function parseBody(data: unknown): unknown {
  if (data == null) return undefined;
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return data;
}

function buildResponse(
  config: InternalAxiosRequestConfig,
  result: MockResult
): AxiosResponse {
  return {
    data: result.data,
    status: result.status,
    statusText: "",
    headers: { "content-type": "application/json" },
    config,
    request: {},
  };
}

function logRequest(
  method: string,
  pathname: string,
  search: string,
  status: number,
  ms: number,
  body: unknown,
  response: unknown
): void {
  const ok = status < 400;
  const statusColor = ok ? "#16a34a" : "#dc2626";
  const label = `%c[mock] %c${method}%c ${pathname}${search} %c${status}%c · ${ms}ms`;
  /* eslint-disable no-console */
  console.groupCollapsed(
    label,
    "color:#6366f1;font-weight:600",
    "color:#0ea5e9;font-weight:600",
    "color:inherit",
    `color:${statusColor};font-weight:600`,
    "color:#6b7280"
  );
  if (body !== undefined) console.log("request:", body);
  console.log("response:", response);
  console.groupEnd();
  /* eslint-enable no-console */
}

export const mockAdapter: AxiosAdapter = async (config) => {
  const method = (config.method ?? "get").toUpperCase();
  const baseURL = config.baseURL ?? "";
  const fullUrl = new URL(config.url ?? "", baseURL || "http://mock.local");
  const pathname = fullUrl.pathname;
  const started = performance.now();

  // Merge params object into query string if axios didn't already do it.
  const query = new URLSearchParams(fullUrl.search);
  if (config.params && typeof config.params === "object") {
    for (const [k, v] of Object.entries(
      config.params as Record<string, unknown>
    )) {
      if (v != null && !query.has(k)) query.set(k, String(v));
    }
  }
  const search = query.toString() ? `?${query.toString()}` : "";

  // Simulate network latency so optimistic UI is visible.
  await new Promise((r) => setTimeout(r, 120));

  const parsedBody = parseBody(config.data);

  for (const route of routes) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(pathname);
    if (!match) continue;
    const params: Record<string, string> = {};
    route.paramNames.forEach((name, i) => {
      params[name] = decodeURIComponent(match[i + 1]);
    });
    const req: MockRequest = {
      method,
      pathname,
      query,
      headers: normalizeHeaders(config.headers),
      body: parsedBody,
      params,
    };
    const result = await route.handler(req);
    const ms = Math.round(performance.now() - started);
    logRequest(method, pathname, search, result.status, ms, parsedBody, result.data);

    if (result.status >= 400) {
      const err: Error & {
        response?: AxiosResponse;
        config?: InternalAxiosRequestConfig;
        isAxiosError?: boolean;
      } = new Error(
        typeof result.data === "object" && result.data && "error" in result.data
          ? String((result.data as { error: unknown }).error)
          : `Request failed with status ${result.status}`
      );
      err.response = buildResponse(config, result);
      err.config = config;
      err.isAxiosError = true;
      throw err;
    }
    return buildResponse(config, result);
  }

  const ms = Math.round(performance.now() - started);
  logRequest(method, pathname, search, 404, ms, parsedBody, {
    error: "no handler",
  });

  const err: Error & {
    response?: AxiosResponse;
    config?: InternalAxiosRequestConfig;
    isAxiosError?: boolean;
  } = new Error(`No mock handler matched ${method} ${pathname}`);
  err.response = buildResponse(config, {
    status: 404,
    data: { error: "not found" },
  });
  err.config = config;
  err.isAxiosError = true;
  throw err;
};
