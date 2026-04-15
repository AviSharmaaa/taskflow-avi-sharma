import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createProject,
  deleteProject,
  getProject,
  getProjectStats,
  listProjects,
  updateProject,
} from "@/api/projects";
import { fetchUsers } from "@/api/auth";

export const projectKeys = {
  all: ["projects"] as const,
  lists: () => [...projectKeys.all, "list"] as const,
  list: (page: number, limit: number) =>
    [...projectKeys.lists(), { page, limit }] as const,
  detail: (id: string) => [...projectKeys.all, "detail", id] as const,
  stats: (id: string) => [...projectKeys.all, "stats", id] as const,
};

export const userKeys = {
  all: ["users"] as const,
};

export function useProjects(params?: { page?: number; limit?: number }) {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 9;
  return useQuery({
    queryKey: projectKeys.list(page, limit),
    queryFn: () => listProjects({ page, limit }),
    placeholderData: (prev) => prev,
  });
}

export function useProject(id: string | undefined) {
  return useQuery({
    queryKey: projectKeys.detail(id ?? ""),
    queryFn: () => getProject(id!),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createProject,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.lists() });
    },
  });
}

export function useUpdateProject(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; description?: string | null }) =>
      updateProject(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.lists() });
      qc.invalidateQueries({ queryKey: projectKeys.detail(id) });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectKeys.lists() });
    },
  });
}

export function useProjectStats(id: string | undefined) {
  return useQuery({
    queryKey: projectKeys.stats(id ?? ""),
    queryFn: () => getProjectStats(id!),
    enabled: !!id,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: userKeys.all,
    queryFn: fetchUsers,
    staleTime: 5 * 60_000,
  });
}
