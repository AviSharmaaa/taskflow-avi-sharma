import { getDb, setDb, toPublicUser, uid, now } from "./db";
import {
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
} from "./jwt";
import type { Task, TaskPriority, TaskStatus } from "@/types";
import { registerRoute, type MockRequest, type MockResult } from "./adapter";

const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];

const ok = (data?: unknown, status = 200): MockResult => ({ status, data });
const err = (status: number, data: Record<string, unknown>): MockResult => ({
  status,
  data,
});
const unauthorized = () => err(401, { error: "unauthorized" });
const forbidden = () => err(403, { error: "forbidden" });
const notFound = () => err(404, { error: "not found" });
const validation = (fields: Record<string, string>) =>
  err(400, { error: "validation failed", fields });

async function getAuthUserId(req: MockRequest): Promise<string | null> {
  const header = req.headers["authorization"];
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  const claims = await verifyToken(token);
  return claims?.user_id ?? null;
}

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}

function isEmail(v: unknown): v is string {
  return typeof v === "string" && /^\S+@\S+\.\S+$/.test(v);
}

// ---------- Auth ----------

registerRoute("POST", "/auth/register", async (req) => {
  const body = asObj(req.body);
  const fields: Record<string, string> = {};
  if (!body.name || typeof body.name !== "string")
    fields.name = "is required";
  if (!isEmail(body.email)) fields.email = "must be a valid email";
  if (
    !body.password ||
    typeof body.password !== "string" ||
    body.password.length < 8
  )
    fields.password = "must be at least 8 characters";
  if (Object.keys(fields).length) return validation(fields);

  const db = getDb();
  const email = (body.email as string).toLowerCase();
  if (db.users.some((u) => u.email === email)) {
    return validation({ email: "is already registered" });
  }

  const user = {
    id: uid(),
    name: body.name as string,
    email,
    password_hash: await hashPassword(body.password as string),
    created_at: now(),
  };
  setDb({ ...db, users: [...db.users, user] });
  const token = await signToken({ user_id: user.id, email: user.email });
  return ok({ token, user: toPublicUser(user) }, 201);
});

registerRoute("POST", "/auth/login", async (req) => {
  const body = asObj(req.body);
  const fields: Record<string, string> = {};
  if (!isEmail(body.email)) fields.email = "must be a valid email";
  if (!body.password || typeof body.password !== "string")
    fields.password = "is required";
  if (Object.keys(fields).length) return validation(fields);

  const db = getDb();
  const user = db.users.find(
    (u) => u.email === (body.email as string).toLowerCase()
  );
  if (!user) return err(401, { error: "invalid credentials" });
  const okPw = await verifyPassword(body.password as string, user.password_hash);
  if (!okPw) return err(401, { error: "invalid credentials" });
  const token = await signToken({ user_id: user.id, email: user.email });
  return ok({ token, user: toPublicUser(user) });
});

registerRoute("GET", "/auth/me", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return unauthorized();
  return ok({ user: toPublicUser(user) });
});

registerRoute("GET", "/users", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  return ok({ users: db.users.map(toPublicUser) });
});

// ---------- Projects ----------

registerRoute("GET", "/projects", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const ownedIds = new Set(
    db.projects.filter((p) => p.owner_id === userId).map((p) => p.id)
  );
  const assignedIds = new Set(
    db.tasks.filter((t) => t.assignee_id === userId).map((t) => t.project_id)
  );
  const all = db.projects
    .filter((p) => ownedIds.has(p.id) || assignedIds.has(p.id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const rawPage = Number(req.query.get("page") ?? 1);
  const rawLimit = Number(req.query.get("limit") ?? 9);
  const limit = Math.max(1, Math.min(100, Number.isFinite(rawLimit) ? rawLimit : 9));
  const total = all.length;
  const total_pages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(
    total_pages,
    Math.max(1, Number.isFinite(rawPage) ? rawPage : 1)
  );
  const start = (page - 1) * limit;
  const projects = all.slice(start, start + limit);

  return ok({ projects, page, limit, total, total_pages });
});

registerRoute("POST", "/projects", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const body = asObj(req.body);
  if (!body.name || typeof body.name !== "string")
    return validation({ name: "is required" });
  const project = {
    id: uid(),
    name: body.name as string,
    description:
      typeof body.description === "string" ? (body.description as string) : null,
    owner_id: userId,
    created_at: now(),
  };
  const db = getDb();
  setDb({ ...db, projects: [...db.projects, project] });
  return ok(project, 201);
});

registerRoute("GET", "/projects/:id", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return notFound();
  const tasks = db.tasks.filter((t) => t.project_id === project.id);
  const hasAccess =
    project.owner_id === userId || tasks.some((t) => t.assignee_id === userId);
  if (!hasAccess) return forbidden();
  return ok({ ...project, tasks });
});

registerRoute("PATCH", "/projects/:id", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const idx = db.projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return notFound();
  if (db.projects[idx].owner_id !== userId) return forbidden();
  const body = asObj(req.body);
  const next = {
    ...db.projects[idx],
    ...(typeof body.name === "string" ? { name: body.name as string } : {}),
    ...(typeof body.description === "string" || body.description === null
      ? { description: (body.description as string | null) ?? null }
      : {}),
  };
  const projects = [...db.projects];
  projects[idx] = next;
  setDb({ ...db, projects });
  return ok(next);
});

registerRoute("DELETE", "/projects/:id", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return notFound();
  if (project.owner_id !== userId) return forbidden();
  setDb({
    ...db,
    projects: db.projects.filter((p) => p.id !== project.id),
    tasks: db.tasks.filter((t) => t.project_id !== project.id),
  });
  return { status: 204 };
});

// ---------- Tasks ----------

registerRoute("GET", "/projects/:id/tasks", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return notFound();
  const allTasks = db.tasks.filter((t) => t.project_id === project.id);
  const hasAccess =
    project.owner_id === userId ||
    allTasks.some((t) => t.assignee_id === userId);
  if (!hasAccess) return forbidden();
  const statusParam = req.query.get("status");
  const assigneeParam = req.query.get("assignee");
  let tasks = allTasks;
  if (statusParam) tasks = tasks.filter((t) => t.status === statusParam);
  if (assigneeParam)
    tasks = tasks.filter(
      (t) =>
        t.assignee_id === assigneeParam ||
        (assigneeParam === "unassigned" && t.assignee_id === null)
    );
  return ok({ tasks });
});

registerRoute("POST", "/projects/:id/tasks", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return notFound();
  const hasAccess =
    project.owner_id === userId ||
    db.tasks.some((t) => t.project_id === project.id && t.assignee_id === userId);
  if (!hasAccess) return forbidden();
  const body = asObj(req.body);
  const fields: Record<string, string> = {};
  if (!body.title || typeof body.title !== "string")
    fields.title = "is required";
  const priority = (body.priority as TaskPriority) ?? "medium";
  if (!PRIORITIES.includes(priority))
    fields.priority = "must be low, medium, or high";
  const status = (body.status as TaskStatus) ?? "todo";
  if (!STATUSES.includes(status))
    fields.status = "must be todo, in_progress, or done";
  if (
    body.assignee_id &&
    typeof body.assignee_id === "string" &&
    !db.users.some((u) => u.id === body.assignee_id)
  ) {
    fields.assignee_id = "user not found";
  }
  if (Object.keys(fields).length) return validation(fields);

  const task: Task = {
    id: uid(),
    title: body.title as string,
    description:
      typeof body.description === "string" ? (body.description as string) : null,
    status,
    priority,
    project_id: project.id,
    assignee_id:
      typeof body.assignee_id === "string"
        ? (body.assignee_id as string)
        : null,
    due_date: typeof body.due_date === "string" ? (body.due_date as string) : null,
    created_at: now(),
    updated_at: now(),
  };
  setDb({ ...db, tasks: [...db.tasks, task] });
  return ok(task, 201);
});

registerRoute("PATCH", "/tasks/:id", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const idx = db.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return notFound();
  const task = db.tasks[idx];
  const project = db.projects.find((p) => p.id === task.project_id);
  if (!project) return notFound();
  const hasAccess =
    project.owner_id === userId || task.assignee_id === userId;
  if (!hasAccess) return forbidden();

  const body = asObj(req.body);
  const fields: Record<string, string> = {};
  if (body.status && !STATUSES.includes(body.status as TaskStatus))
    fields.status = "invalid status";
  if (body.priority && !PRIORITIES.includes(body.priority as TaskPriority))
    fields.priority = "invalid priority";
  if (
    typeof body.assignee_id === "string" &&
    !db.users.some((u) => u.id === body.assignee_id)
  ) {
    fields.assignee_id = "user not found";
  }
  if (Object.keys(fields).length) return validation(fields);

  const next: Task = {
    ...task,
    ...(typeof body.title === "string" ? { title: body.title as string } : {}),
    ...(typeof body.description === "string" || body.description === null
      ? { description: (body.description as string | null) ?? null }
      : {}),
    ...(body.status ? { status: body.status as TaskStatus } : {}),
    ...(body.priority ? { priority: body.priority as TaskPriority } : {}),
    ...(typeof body.assignee_id !== "undefined"
      ? { assignee_id: (body.assignee_id as string | null) ?? null }
      : {}),
    ...(typeof body.due_date !== "undefined"
      ? { due_date: (body.due_date as string | null) ?? null }
      : {}),
    updated_at: now(),
  };
  const tasks = [...db.tasks];
  tasks[idx] = next;
  setDb({ ...db, tasks });
  return ok(next);
});

registerRoute("DELETE", "/tasks/:id", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const task = db.tasks.find((t) => t.id === req.params.id);
  if (!task) return notFound();
  const project = db.projects.find((p) => p.id === task.project_id);
  if (!project) return notFound();
  if (project.owner_id !== userId) return forbidden();
  setDb({ ...db, tasks: db.tasks.filter((t) => t.id !== task.id) });
  return { status: 204 };
});

registerRoute("GET", "/projects/:id/stats", async (req) => {
  const userId = await getAuthUserId(req);
  if (!userId) return unauthorized();
  const db = getDb();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return notFound();
  const tasks = db.tasks.filter((t) => t.project_id === project.id);
  const hasAccess =
    project.owner_id === userId || tasks.some((t) => t.assignee_id === userId);
  if (!hasAccess) return forbidden();
  const byStatus: Record<TaskStatus, number> = {
    todo: 0,
    in_progress: 0,
    done: 0,
  };
  const byAssignee: Record<string, number> = {};
  for (const t of tasks) {
    byStatus[t.status]++;
    const key = t.assignee_id ?? "unassigned";
    byAssignee[key] = (byAssignee[key] ?? 0) + 1;
  }
  return ok({ by_status: byStatus, by_assignee: byAssignee });
});
