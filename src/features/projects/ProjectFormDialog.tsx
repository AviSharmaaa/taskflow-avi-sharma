import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateProject, useUpdateProject } from "./queries";
import { applyApiFieldErrors } from "@/lib/form-errors";
import type { Project } from "@/types";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project | null;
}

export function ProjectFormDialog({ open, onOpenChange, project }: Props) {
  const isEdit = !!project;
  const create = useCreateProject();
  const update = useUpdateProject(project?.id ?? "");
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "" },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: project?.name ?? "",
        description: project?.description ?? "",
      });
      setFormError(null);
    }
  }, [open, project, reset]);

  async function onSubmit(values: FormValues) {
    setFormError(null);
    const payload = {
      name: values.name.trim(),
      description: values.description?.trim() || null,
    };
    try {
      if (isEdit) {
        await update.mutateAsync(payload);
        toast.success(`Updated "${payload.name}"`);
      } else {
        await create.mutateAsync(payload);
        toast.success(`Created "${payload.name}"`);
      }
      onOpenChange(false);
    } catch (err) {
      setFormError(applyApiFieldErrors(err, setError));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit project" : "Create project"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the project name and description."
              : "Projects group related tasks together."}
          </DialogDescription>
        </DialogHeader>
        <form
          id="project-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          noValidate
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="project-name"
              required
              autoFocus
              aria-invalid={!!errors.name}
              aria-describedby={
                errors.name ? "project-name-error" : undefined
              }
              {...register("name")}
            />
            {errors.name && (
              <p id="project-name-error" className="text-xs text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="project-description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="project-description"
              rows={3}
              placeholder="Optional"
              aria-invalid={!!errors.description}
              aria-describedby={
                errors.description ? "project-description-error" : undefined
              }
              {...register("description")}
            />
            {errors.description && (
              <p
                id="project-description-error"
                className="text-xs text-destructive"
              >
                {errors.description.message}
              </p>
            )}
          </div>
          {formError && (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {formError}
            </p>
          )}
        </form>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="project-form" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            {isEdit ? "Save changes" : "Create project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
