import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Project } from "@/types";
import { useAuth } from "@/auth/AuthContext";
import { formatDate } from "@/lib/date";
import { fadeUp } from "@/lib/motion";

interface Props {
  project: Project;
  onEdit: (p: Project) => void;
  onDelete: (p: Project) => void;
}

export function ProjectCard({ project, onEdit, onDelete }: Props) {
  const { user } = useAuth();
  const isOwner = user?.id === project.owner_id;

  return (
    <motion.article
      variants={fadeUp}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col overflow-hidden rounded-xl border bg-card p-5 shadow-(--shadow-micro) transition-shadow hover:shadow-(--shadow-soft)"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[0.65rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {isOwner ? "Owner" : "Member"}
          </p>
          <h3 className="mt-1.5 truncate text-[1.05rem] font-medium leading-tight">
            <Link
              to={`/projects/${project.id}`}
              className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline"
            >
              {project.name}
            </Link>
          </h3>
        </div>
        {isOwner && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Project actions"
                className="relative z-10 -mr-1 -mt-1 shrink-0"
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onEdit(project)}>
                <Pencil className="mr-2 size-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => onDelete(project)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <p className="mt-3 line-clamp-2 min-h-10 text-sm text-muted-foreground">
        {project.description || "No description yet."}
      </p>
      <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
        <span>Created {formatDate(project.created_at)}</span>
        <span className="inline-flex items-center gap-1 text-foreground/60 transition-colors group-hover:text-primary">
          Open
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </motion.article>
  );
}
