import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  ListChecks,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useAuth } from "@/auth/AuthContext";
import {
  useDeleteProject,
  useProject,
  useUsers,
} from "@/features/projects/queries";
import { ProjectFormDialog } from "@/features/projects/ProjectFormDialog";
import { ProjectStats } from "@/features/projects/ProjectStats";
import {
  useChangeTaskStatus,
  useDeleteTask,
  useTasks,
} from "@/features/tasks/queries";
import { TaskFormSheet } from "@/features/tasks/TaskFormSheet";
import { TaskBoard } from "@/features/tasks/TaskBoard";
import {
  TaskFilters,
  UNASSIGNED_FILTER,
  type TaskFiltersValue,
} from "@/features/tasks/TaskFilters";
import { extractApiError } from "@/api/client";
import type { Task, TaskStatus } from "@/types";
import { useNavigate } from "react-router-dom";
import { useDocumentTitle } from "@/lib/use-document-title";

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const projectId = id!;
  const navigate = useNavigate();
  const { user } = useAuth();

  const project = useProject(projectId);
  useDocumentTitle(project.data?.name);
  const tasks = useTasks(projectId);
  const users = useUsers();
  const changeStatus = useChangeTaskStatus(projectId);
  const deleteTask = useDeleteTask(projectId);
  const deleteProject = useDeleteProject();

  const [filters, setFilters] = useState<TaskFiltersValue>({
    status: null,
    assignee: null,
  });
  const [taskOpen, setTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [projectEditOpen, setProjectEditOpen] = useState(false);
  const [projectDeleteOpen, setProjectDeleteOpen] = useState(false);

  const isOwner = user?.id === project.data?.owner_id;

  const filteredTasks = useMemo(() => {
    if (!tasks.data) return [];
    return tasks.data.filter((t) => {
      if (filters.status && t.status !== filters.status) return false;
      if (filters.assignee) {
        if (filters.assignee === UNASSIGNED_FILTER) {
          if (t.assignee_id !== null) return false;
        } else if (t.assignee_id !== filters.assignee) {
          return false;
        }
      }
      return true;
    });
  }, [tasks.data, filters]);

  function openCreateTask() {
    setEditingTask(null);
    setTaskOpen(true);
  }

  function openEditTask(t: Task) {
    setEditingTask(t);
    setTaskOpen(true);
  }

  function handleStatusChange(task: Task, status: TaskStatus) {
    changeStatus.mutate(
      { id: task.id, status },
      {
        onError: (err) => toast.error(extractApiError(err).error),
      }
    );
  }

  async function handleDeleteTask() {
    if (!deletingTask) return;
    const title = deletingTask.title;
    try {
      await deleteTask.mutateAsync(deletingTask.id);
      toast.success(`Deleted "${title}"`);
      setDeletingTask(null);
    } catch (err) {
      toast.error(extractApiError(err).error);
    }
  }

  async function handleDeleteProject() {
    const name = project.data?.name;
    try {
      await deleteProject.mutateAsync(projectId);
      toast.success(name ? `Deleted "${name}"` : "Project deleted");
      navigate("/projects", { replace: true });
    } catch (err) {
      toast.error(extractApiError(err).error);
    }
  }

  if (project.isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="space-y-6"
      >
        <Skeleton className="h-10 w-48" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
        <span className="sr-only">Loading project</span>
      </div>
    );
  }

  if (project.isError || !project.data) {
    return (
      <EmptyState
        icon={RefreshCw}
        title="Couldn't load this project"
        description="It may not exist or you may not have access."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/projects">
              <ArrowLeft className="size-4" />
              Back to projects
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="mb-8 space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 text-muted-foreground hover:text-foreground">
          <Link to="/projects">
            <ArrowLeft className="size-3.5" />
            All projects
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-3xl">
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Project
            </p>
            <h1 className="mt-2 truncate font-display text-[clamp(1.75rem,3vw,2.5rem)] font-normal leading-[1.05] tracking-display">
              {project.data.name}
            </h1>
            {project.data.description && (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {project.data.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={openCreateTask}>
              <Plus className="size-4" />
              New task
            </Button>
            {isOwner && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Project actions"
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuItem
                    onSelect={() => setProjectEditOpen(true)}
                  >
                    <Pencil className="mr-2 size-4" />
                    Edit project
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => setProjectDeleteOpen(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 size-4" />
                    Delete project
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>

      <div className="mb-6">
        <ProjectStats projectId={projectId} />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <TaskFilters
          value={filters}
          onChange={setFilters}
          users={users.data ?? []}
        />
        {tasks.data && (
          <p className="text-xs text-muted-foreground">
            {filteredTasks.length} of {tasks.data.length} tasks
          </p>
        )}
      </div>

      {tasks.isLoading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="grid gap-4 md:grid-cols-3"
        >
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
          <span className="sr-only">Loading tasks</span>
        </div>
      ) : tasks.isError ? (
        <EmptyState
          icon={RefreshCw}
          title="Couldn't load tasks"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => tasks.refetch()}
            >
              <RefreshCw className="size-4" />
              Retry
            </Button>
          }
        />
      ) : tasks.data && tasks.data.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No tasks yet"
          description="Add your first task to get started."
          action={
            <Button onClick={openCreateTask}>
              <Plus className="size-4" />
              New task
            </Button>
          }
        />
      ) : (
        <TaskBoard
          tasks={filteredTasks}
          users={users.data ?? []}
          canManage={isOwner}
          onEdit={openEditTask}
          onDelete={setDeletingTask}
          onStatusChange={handleStatusChange}
        />
      )}

      <TaskFormSheet
        open={taskOpen}
        onOpenChange={setTaskOpen}
        projectId={projectId}
        task={editingTask}
      />
      <ProjectFormDialog
        open={projectEditOpen}
        onOpenChange={setProjectEditOpen}
        project={project.data}
      />
      <ConfirmDialog
        open={!!deletingTask}
        onOpenChange={(o) => !o && setDeletingTask(null)}
        title="Delete task?"
        description={`"${deletingTask?.title ?? ""}" will be removed permanently.`}
        confirmLabel="Delete task"
        destructive
        loading={deleteTask.isPending}
        onConfirm={handleDeleteTask}
      />
      <ConfirmDialog
        open={projectDeleteOpen}
        onOpenChange={setProjectDeleteOpen}
        title={`Delete "${project.data.name}"?`}
        description="This will permanently remove the project and all its tasks."
        confirmLabel="Delete project"
        destructive
        loading={deleteProject.isPending}
        onConfirm={handleDeleteProject}
      />
    </>
  );
}
