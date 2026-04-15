import { useEffect } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjectStats } from "./queries";
import { STATUS_META } from "@/features/tasks/constants";
import { cn } from "@/lib/utils";
import { easeOutQuart } from "@/lib/motion";

const ORDER = ["todo", "in_progress", "done"] as const;

function CountUp({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v));
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.6, ease: easeOutQuart });
    return () => controls.stop();
  }, [value, mv]);
  return <motion.span>{rounded}</motion.span>;
}

export function ProjectStats({ projectId }: { projectId: string }) {
  const { data, isLoading } = useProjectStats(projectId);

  if (isLoading) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {ORDER.map((s) => (
          <Skeleton key={s} className="h-24 rounded-xl sm:h-20" />
        ))}
      </div>
    );
  }
  if (!data) return null;

  const total =
    data.by_status.todo + data.by_status.in_progress + data.by_status.done;

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {ORDER.map((status, i) => {
        const meta = STATUS_META[status];
        const count = data.by_status[status];
        const pct = total === 0 ? 0 : Math.round((count / total) * 100);
        return (
          <motion.div
            key={status}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.4,
              delay: i * 0.05,
              ease: easeOutQuart,
            }}
            className="relative overflow-hidden rounded-xl border bg-card px-3 py-3 shadow-(--shadow-micro) sm:px-4 sm:py-3.5"
          >
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cn("size-1.5 shrink-0 rounded-full", meta.accent)}
                  aria-hidden
                />
                <span className="truncate text-[0.65rem] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  {meta.label}
                </span>
              </div>
              <span className="text-[0.7rem] tabular-nums text-muted-foreground">
                {pct}%
              </span>
            </div>
            <p className="mt-1.5 font-display text-2xl font-normal tabular-nums tracking-display sm:text-3xl">
              <CountUp value={count} />
            </p>
            <div
              aria-hidden
              className={cn(
                "absolute bottom-0 left-0 h-0.5 origin-left",
                meta.accent
              )}
              style={{ width: `${pct}%` }}
            />
          </motion.div>
        );
      })}
    </div>
  );
}
