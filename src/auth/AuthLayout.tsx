import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { easeOutQuart } from "@/lib/motion";

interface Props {
  children: ReactNode;
}

export function AuthLayout({ children }: Props) {
  return (
    <div className="relative min-h-svh bg-background">
      <div className="grid min-h-svh w-full lg:grid-cols-[1.05fr_1fr]">
        {/* Brand panel — hidden on mobile */}
        <aside className="relative hidden overflow-hidden border-r bg-gradient-to-br from-background via-background to-secondary/40 lg:block">
          <div className="absolute inset-0 bg-dot-grid opacity-70" aria-hidden />
          <div
            className="absolute -top-24 -left-24 size-[28rem] rounded-full bg-primary/10 blur-3xl"
            aria-hidden
          />
          <div
            className="absolute bottom-0 right-0 size-[22rem] translate-x-1/3 translate-y-1/3 rounded-full bg-[oklch(0.6_0.12_155/0.12)] blur-3xl"
            aria-hidden
          />

          <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
            <Link to="/" className="group inline-flex items-center gap-2.5">
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-lg bg-foreground text-background"
              >
                <svg
                  viewBox="0 0 16 16"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 4.5h5M3 8h10M3 11.5h7" />
                </svg>
              </span>
              <span className="text-sm font-medium tracking-tight">
                TaskFlow
              </span>
            </Link>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: easeOutQuart }}
              className="max-w-lg"
            >
              <p className="mb-6 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                A quieter place for work
              </p>
              <h1 className="font-display text-[clamp(2.5rem,4.5vw,4rem)] font-normal leading-[1.02] tracking-display text-foreground">
                Organize <em className="italic text-primary">what matters.</em>{" "}
                Ignore what doesn&apos;t.
              </h1>
              <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
                Projects, tasks, and a board that gets out of your way.
                No meetings. No reminders about reminders. Just the work.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.6, ease: easeOutQuart }}
              className="flex items-center gap-6 text-xs text-muted-foreground"
            >
              <span className="inline-flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                Keyboard-first
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="size-1.5 rounded-full bg-[oklch(0.6_0.12_155)]"
                  aria-hidden
                />
                Drag to reorder
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="size-1.5 rounded-full bg-[oklch(0.72_0.14_80)]"
                  aria-hidden
                />
                Dark mode
              </span>
            </motion.div>
          </div>
        </aside>

        {/* Form side */}
        <main className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: easeOutQuart, delay: 0.1 }}
            className="w-full max-w-sm"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
