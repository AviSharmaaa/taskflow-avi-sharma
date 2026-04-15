import { api } from "./client";
import type { Project, ProjectWithTasks } from "@/types";

export interface PaginatedProjects {
  projects: Project[];
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export async function listProjects(params?: {
  page?: number;
  limit?: number;
}): Promise<PaginatedProjects> {
  const { data } = await api.get<PaginatedProjects>("/projects", { params });
  return data;
}

export async function getProject(id: string): Promise<ProjectWithTasks> {
  const { data } = await api.get<ProjectWithTasks>(`/projects/${id}`);
  return data;
}

export async function createProject(input: {
  name: string;
  description?: string | null;
}): Promise<Project> {
  const { data } = await api.post<Project>("/projects", input);
  return data;
}

export async function updateProject(
  id: string,
  input: { name?: string; description?: string | null }
): Promise<Project> {
  const { data } = await api.patch<Project>(`/projects/${id}`, input);
  return data;
}

export async function deleteProject(id: string): Promise<void> {
  await api.delete(`/projects/${id}`);
}

export interface ProjectStats {
  by_status: { todo: number; in_progress: number; done: number };
  by_assignee: Record<string, number>;
}

export async function getProjectStats(id: string): Promise<ProjectStats> {
  const { data } = await api.get<ProjectStats>(`/projects/${id}/stats`);
  return data;
}
