import axios, { AxiosError } from "axios";
import { mockAdapter } from "@/mocks/adapter";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

const TOKEN_KEY = "taskflow-token";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  adapter: mockAdapter,
});

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      for (const l of unauthorizedListeners) l();
    }
    return Promise.reject(error);
  }
);

export interface ApiErrorShape {
  error: string;
  fields?: Record<string, string>;
}

export function extractApiError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error) && error.response?.data) {
    const data = error.response.data as ApiErrorShape;
    if (typeof data.error === "string") return data;
  }
  return { error: "something went wrong" };
}
