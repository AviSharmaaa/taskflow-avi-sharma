import type { Project, Task, User } from "@/types";

export interface StoredUser extends User {
  password_hash: string;
}

export interface MockDb {
  users: StoredUser[];
  projects: Project[];
  tasks: Task[];
}

const STORAGE_KEY = "taskflow-mock-db";

export function loadDb(): MockDb | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MockDb;
  } catch {
    return null;
  }
}

export function saveDb(db: MockDb): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetDb(): void {
  localStorage.removeItem(STORAGE_KEY);
}

let memoryDb: MockDb = { users: [], projects: [], tasks: [] };

export function getDb(): MockDb {
  return memoryDb;
}

export function setDb(db: MockDb): void {
  memoryDb = db;
  saveDb(db);
}

export function initDb(db: MockDb): void {
  memoryDb = db;
}

export function uid(): string {
  return crypto.randomUUID();
}

export function now(): string {
  return new Date().toISOString();
}

export function toPublicUser(u: StoredUser): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    created_at: u.created_at,
  };
}
