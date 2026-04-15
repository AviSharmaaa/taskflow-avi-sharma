import type { ReactNode } from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { easeOutQuart } from "@/lib/motion";

interface Props {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: easeOutQuart }}
      className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-16 text-center"
    >
      {Icon && (
        <div
          aria-hidden
          className="flex size-11 items-center justify-center rounded-full border bg-background text-foreground/70 shadow-(--shadow-micro)"
        >
          <Icon className="size-4" />
        </div>
      )}
      <div className="space-y-1.5">
        <h2 className="font-display text-xl font-normal tracking-display">
          {title}
        </h2>
        {description && (
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </motion.div>
  );
}
