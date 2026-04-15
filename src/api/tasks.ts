import { api } from "./client";
import type { Task, TaskPriority, TaskStatus } from "@/types";

export interface TaskFilters {
  status?: TaskStatus;
  assignee?: string;
}

export async function listTasks(
  projectId: string,
  filters: TaskFilters = {}
): Promise<Task[]> {
  const { data } = await api.get<{ tasks: Task[] }>(
    `/projects/${projectId}/tasks`,
    { params: filters }
  );
  return data.tasks;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  due_date?: string | null;
}

export async function createTask(
  projectId: string,
  input: CreateTaskInput
): Promise<Task> {
  const { data } = await api.post<Task>(`/projects/${projectId}/tasks`, input);
  return data;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee_id?: string | null;
  due_date?: string | null;
}

export async function updateTask(
  taskId: string,
  input: UpdateTaskInput
): Promise<Task> {
  const { data } = await api.patch<Task>(`/tasks/${taskId}`, input);
  return data;
}

export async function deleteTask(taskId: string): Promise<void> {
  await api.delete(`/tasks/${taskId}`);
}
