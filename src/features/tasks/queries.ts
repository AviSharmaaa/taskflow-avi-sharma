import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  type CreateTaskInput,
  type TaskFilters,
  type UpdateTaskInput,
} from "@/api/tasks";
import type { Task } from "@/types";
import { projectKeys } from "@/features/projects/queries";

export const taskKeys = {
  all: ["tasks"] as const,
  list: (projectId: string, filters?: TaskFilters) =>
    [...taskKeys.all, "list", projectId, filters ?? {}] as const,
};

export function useTasks(projectId: string | undefined, filters?: TaskFilters) {
  return useQuery({
    queryKey: taskKeys.list(projectId ?? "", filters),
    queryFn: () => listTasks(projectId!, filters),
    enabled: !!projectId,
  });
}

export function useCreateTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTask(projectId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...taskKeys.all, "list", projectId] });
      qc.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
      qc.invalidateQueries({ queryKey: projectKeys.stats(projectId) });
    },
  });
}

export function useUpdateTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; input: UpdateTaskInput }) =>
      updateTask(vars.id, vars.input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...taskKeys.all, "list", projectId] });
      qc.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
      qc.invalidateQueries({ queryKey: projectKeys.stats(projectId) });
    },
  });
}

export function useDeleteTask(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTask,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [...taskKeys.all, "list", projectId] });
      qc.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
      qc.invalidateQueries({ queryKey: projectKeys.stats(projectId) });
    },
  });
}

export function useChangeTaskStatus(projectId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; status: Task["status"] }) =>
      updateTask(vars.id, { status: vars.status }),
    onMutate: async (vars) => {
      const queryKey = [...taskKeys.all, "list", projectId];
      await qc.cancelQueries({ queryKey });
      const snapshots = qc.getQueriesData<Task[]>({ queryKey });
      for (const [key, data] of snapshots) {
        if (!data) continue;
        qc.setQueryData<Task[]>(
          key,
          data.map((t) =>
            t.id === vars.id ? { ...t, status: vars.status } : t
          )
        );
      }
      return { snapshots };
    },
    onError: (_err, _vars, ctx) => {
      if (!ctx) return;
      for (const [key, data] of ctx.snapshots) {
        qc.setQueryData(key, data);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [...taskKeys.all, "list", projectId] });
      qc.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
      qc.invalidateQueries({ queryKey: projectKeys.stats(projectId) });
    },
  });
}
