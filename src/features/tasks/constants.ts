import type { TaskPriority, TaskStatus } from "@/types";

export const STATUS_META: Record<
  TaskStatus,
  { label: string; badge: string; accent: string }
> = {
  todo: {
    label: "To do",
    badge:
      "bg-muted text-foreground/70 ring-1 ring-inset ring-border",
    accent: "bg-foreground/30",
  },
  in_progress: {
    label: "In progress",
    badge:
      "bg-primary/10 text-primary ring-1 ring-inset ring-primary/20",
    accent: "bg-primary",
  },
  done: {
    label: "Done",
    badge:
      "bg-[oklch(0.94_0.04_155)] text-[oklch(0.38_0.08_155)] ring-1 ring-inset ring-[oklch(0.55_0.11_155/0.2)] dark:bg-[oklch(0.3_0.05_155)] dark:text-[oklch(0.85_0.1_155)]",
    accent: "bg-[oklch(0.6_0.12_155)]",
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; className: string }
> = {
  low: {
    label: "Low",
    className:
      "bg-muted text-muted-foreground ring-1 ring-inset ring-border",
  },
  medium: {
    label: "Medium",
    className:
      "bg-[oklch(0.97_0.04_80)] text-[oklch(0.42_0.1_70)] ring-1 ring-inset ring-[oklch(0.72_0.14_80/0.3)] dark:bg-[oklch(0.32_0.05_80)] dark:text-[oklch(0.88_0.1_80)]",
  },
  high: {
    label: "High",
    className:
      "bg-[oklch(0.96_0.04_20)] text-[oklch(0.45_0.16_20)] ring-1 ring-inset ring-[oklch(0.6_0.18_20/0.3)] dark:bg-[oklch(0.32_0.06_20)] dark:text-[oklch(0.88_0.12_20)]",
  },
};

export const STATUSES: TaskStatus[] = ["todo", "in_progress", "done"];
export const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];
