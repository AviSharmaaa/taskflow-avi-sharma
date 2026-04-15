import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Plus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ProjectCard } from "@/features/projects/ProjectCard";
import { ProjectFormDialog } from "@/features/projects/ProjectFormDialog";
import {
  useDeleteProject,
  useProjects,
} from "@/features/projects/queries";
import type { Project } from "@/types";
import { extractApiError } from "@/api/client";
import { useDocumentTitle } from "@/lib/use-document-title";
import { stagger } from "@/lib/motion";

const PAGE_SIZE = 9;

export default function Projects() {
  useDocumentTitle("Projects");
  const [searchParams, setSearchParams] = useSearchParams();
  const pageParam = Number(searchParams.get("page") ?? 1);
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  const { data, isLoading, isError, isPlaceholderData, refetch } = useProjects({
    page,
    limit: PAGE_SIZE,
  });
  const deleteMutation = useDeleteProject();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const projects = data?.projects;
  const totalPages = data?.total_pages ?? 1;
  const total = data?.total ?? 0;

  function goToPage(next: number) {
    const clamped = Math.min(Math.max(1, next), totalPages);
    const params = new URLSearchParams(searchParams);
    if (clamped === 1) params.delete("page");
    else params.set("page", String(clamped));
    setSearchParams(params, { replace: false });
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(p: Project) {
    setEditing(p);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    const name = deleting.name;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      toast.success(`Deleted "${name}"`);
      setDeleting(null);
    } catch (err) {
      toast.error(extractApiError(err).error);
    }
  }

  return (
    <>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Workspace
          </p>
          <h1 className="mt-2 font-display text-[clamp(2rem,3.5vw,2.75rem)] font-normal leading-[1.05] tracking-display">
            Your projects
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Everything you own and everywhere you&apos;ve been invited. Open
            one to manage its tasks.
          </p>
        </div>
        <Button size="lg" className="h-10" onClick={openCreate}>
          <Plus className="size-4" />
          New project
        </Button>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
          <span className="sr-only">Loading projects</span>
        </div>
      )}

      {isError && (
        <EmptyState
          icon={RefreshCw}
          title="Couldn't load projects"
          description="Something went wrong. Try again."
          action={
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="size-4" />
              Retry
            </Button>
          }
        />
      )}

      {projects && projects.length === 0 && (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create your first project to start adding tasks."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              New project
            </Button>
          }
        />
      )}

      {projects && projects.length > 0 && (
        <>
          <motion.div
            variants={stagger(0.06)}
            initial="hidden"
            animate="visible"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            // Dim briefly while fetching a new page so the transition reads.
            style={{ opacity: isPlaceholderData ? 0.6 : 1 }}
          >
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onEdit={openEdit}
                onDelete={setDeleting}
              />
            ))}
          </motion.div>

          {totalPages > 1 && (
            <nav
              aria-label="Projects pagination"
              className="mt-8 flex items-center justify-between gap-4"
            >
              <p className="text-xs text-muted-foreground">
                Page {page} of {totalPages} · {total} projects
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= totalPages}
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}

      <ProjectFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        project={editing}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete "${deleting?.name ?? ""}"?`}
        description="This will permanently remove the project and all its tasks."
        confirmLabel="Delete project"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </>
  );
}
