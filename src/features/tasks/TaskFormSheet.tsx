import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Task, TaskPriority, TaskStatus } from "@/types";
import { applyApiFieldErrors } from "@/lib/form-errors";
import { toDateInputValue } from "@/lib/date";
import { useUsers } from "@/features/projects/queries";
import { useCreateTask, useUpdateTask } from "./queries";
import { PRIORITIES, STATUSES, PRIORITY_META, STATUS_META } from "./constants";

const UNASSIGNED = "__unassigned__";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]),
  priority: z.enum(["low", "medium", "high"]),
  assignee_id: z.string(),
  due_date: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  task?: Task | null;
}

export function TaskFormSheet({ open, onOpenChange, projectId, task }: Props) {
  const isEdit = !!task;
  const create = useCreateTask(projectId);
  const update = useUpdateTask(projectId);
  const { data: users } = useUsers();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      assignee_id: UNASSIGNED,
      due_date: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: task?.title ?? "",
        description: task?.description ?? "",
        status: (task?.status as TaskStatus) ?? "todo",
        priority: (task?.priority as TaskPriority) ?? "medium",
        assignee_id: task?.assignee_id ?? UNASSIGNED,
        due_date: toDateInputValue(task?.due_date),
      });
      setFormError(null);
    }
  }, [open, task, reset]);

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const payload = {
      title: values.title.trim(),
      description: values.description?.trim() || null,
      status: values.status,
      priority: values.priority,
      assignee_id:
        values.assignee_id === UNASSIGNED ? null : values.assignee_id,
      due_date: values.due_date || null,
    };
    try {
      if (isEdit && task) {
        await update.mutateAsync({ id: task.id, input: payload });
        toast.success(`Updated "${payload.title}"`);
      } else {
        await create.mutateAsync(payload);
        toast.success(`Created "${payload.title}"`);
      }
      onOpenChange(false);
    } catch (err) {
      setFormError(applyApiFieldErrors(err, setError));
    }
  }

  const status = watch("status");
  const priority = watch("priority");
  const assigneeId = watch("assignee_id");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>{isEdit ? "Edit task" : "New task"}</SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Update task details and save."
              : "Add a task to this project."}
          </SheetDescription>
        </SheetHeader>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-1 flex-col overflow-hidden"
          noValidate
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-title" className="text-sm font-medium">
                Title
              </label>
              <Input
                id="task-title"
                required
                autoFocus
                aria-invalid={!!errors.title}
                aria-describedby={
                  errors.title ? "task-title-error" : undefined
                }
                {...register("title")}
              />
              {errors.title && (
                <p id="task-title-error" className="text-xs text-destructive">
                  {errors.title.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-description" className="text-sm font-medium">
                Description
              </label>
              <Textarea
                id="task-description"
                rows={3}
                placeholder="Optional"
                {...register("description")}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="task-status" className="text-sm font-medium">
                  Status
                </label>
                <Select
                  value={status}
                  onValueChange={(v) => setValue("status", v as TaskStatus)}
                >
                  <SelectTrigger id="task-status" aria-label="Status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_META[s].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="task-priority" className="text-sm font-medium">
                  Priority
                </label>
                <Select
                  value={priority}
                  onValueChange={(v) => setValue("priority", v as TaskPriority)}
                >
                  <SelectTrigger id="task-priority" aria-label="Priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {PRIORITY_META[p].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-assignee" className="text-sm font-medium">
                Assignee
              </label>
              <Select
                value={assigneeId}
                onValueChange={(v) => setValue("assignee_id", v)}
              >
                <SelectTrigger id="task-assignee" aria-label="Assignee">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                  {users?.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="task-due" className="text-sm font-medium">
                Due date
              </label>
              <Input id="task-due" type="date" {...register("due_date")} />
            </div>
            {formError && (
              <p
                role="alert"
                className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {formError}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t bg-muted/40 px-5 py-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Save changes" : "Create task"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
