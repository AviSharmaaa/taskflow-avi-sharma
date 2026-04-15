import { Calendar, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus, User } from "@/types";
import { formatDate, isPastDate } from "@/lib/date";
import { PRIORITY_META, STATUSES, STATUS_META } from "./constants";

interface Props {
  task: Task;
  users: User[];
  canManage: boolean;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  onStatusChange: (t: Task, status: TaskStatus) => void;
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function TaskCard({
  task,
  users,
  canManage,
  onEdit,
  onDelete,
  onStatusChange,
}: Props) {
  const assignee = users.find((u) => u.id === task.assignee_id);
  const overdue = task.status !== "done" && isPastDate(task.due_date);

  return (
    <div className="group rounded-lg border bg-card p-3.5 text-card-foreground shadow-(--shadow-micro) transition-shadow hover:shadow-(--shadow-soft)">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.875rem] font-medium leading-snug text-foreground">
          {task.title}
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Task actions"
              className="-mr-1 -mt-0.5 text-muted-foreground opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Move to</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                {STATUSES.map((s) => (
                  <DropdownMenuItem
                    key={s}
                    disabled={s === task.status}
                    onSelect={() => onStatusChange(task, s)}
                  >
                    {STATUS_META[s].label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onSelect={() => onEdit(task)}>
              <Pencil className="mr-2 size-4" />
              Edit
            </DropdownMenuItem>
            {canManage && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => onDelete(task)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="mr-2 size-4" />
                  Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {task.description}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] font-medium",
            PRIORITY_META[task.priority].className
          )}
        >
          {PRIORITY_META[task.priority].label}
        </span>
        {task.due_date && (
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[0.7rem] tabular-nums",
              overdue ? "text-destructive" : "text-muted-foreground"
            )}
          >
            <Calendar className="size-3" />
            {formatDate(task.due_date)}
          </span>
        )}
        <div className="ml-auto">
          {assignee ? (
            <Avatar
              className="size-6 ring-1 ring-border"
              title={assignee.name}
              aria-label={`Assigned to ${assignee.name}`}
            >
              <AvatarFallback className="bg-primary/10 text-[0.6rem] font-medium text-primary">
                {initials(assignee.name)}
              </AvatarFallback>
            </Avatar>
          ) : (
            <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
              Unassigned
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
