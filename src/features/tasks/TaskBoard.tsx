import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { TaskCard } from "./TaskCard";
import { STATUSES, STATUS_META } from "./constants";
import type { Task, TaskStatus, User } from "@/types";
import { easeOutQuart, stagger } from "@/lib/motion";

interface Props {
  tasks: Task[];
  users: User[];
  canManage: boolean;
  onEdit: (t: Task) => void;
  onDelete: (t: Task) => void;
  onStatusChange: (t: Task, status: TaskStatus) => void;
}

function DraggableCard({
  task,
  children,
}: {
  task: Task;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: task.id, data: { status: task.status } });
  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      aria-label={`${task.title}. Current status ${STATUS_META[task.status].label}.`}
      className="cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:cursor-grabbing"
    >
      {children}
    </div>
  );
}

function Column({
  status,
  count,
  children,
}: {
  status: TaskStatus;
  count: number;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = STATUS_META[status];
  const headingId = `column-${status}-heading`;
  return (
    <motion.section
      ref={setNodeRef}
      aria-labelledby={headingId}
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: easeOutQuart }}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-muted/40 p-3 transition-colors",
        isOver && "border-primary/40 bg-primary/[0.04]"
      )}
    >
      <header className="flex items-center justify-between px-1 pt-0.5">
        <div className="flex items-center gap-2">
          <span
            className={cn("size-2 rounded-full", meta.accent)}
            aria-hidden
          />
          <h2
            id={headingId}
            className="text-[0.7rem] font-medium uppercase tracking-[0.14em] text-muted-foreground"
          >
            {meta.label}
            <span className="sr-only"> ({count} tasks)</span>
          </h2>
        </div>
        <span
          aria-hidden
          className="rounded-full bg-background px-2 py-0.5 text-[0.7rem] font-medium text-foreground/80 ring-1 ring-border tabular-nums"
        >
          {count}
        </span>
      </header>
      <div className="flex flex-col gap-2">{children}</div>
    </motion.section>
  );
}

const cardVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: easeOutQuart } },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.18, ease: easeOutQuart } },
};

export function TaskBoard({
  tasks,
  users,
  canManage,
  onEdit,
  onDelete,
  onStatusChange,
}: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor)
  );

  const grouped: Record<TaskStatus, Task[]> = {
    todo: [],
    in_progress: [],
    done: [],
  };
  for (const t of tasks) grouped[t.status].push(t);

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  function handleDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const nextStatus = over.id as TaskStatus;
    if (!STATUSES.includes(nextStatus)) return;
    const task = tasks.find((t) => t.id === active.id);
    if (!task || task.status === nextStatus) return;
    onStatusChange(task, nextStatus);
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => {
            const t = tasks.find((x) => x.id === active.id);
            return t ? `Picked up task "${t.title}".` : "Picked up task.";
          },
          onDragOver: ({ active, over }) => {
            const t = tasks.find((x) => x.id === active.id);
            if (!t || !over) return "";
            const label = STATUS_META[over.id as TaskStatus]?.label;
            return label ? `Task "${t.title}" is over ${label}.` : "";
          },
          onDragEnd: ({ active, over }) => {
            const t = tasks.find((x) => x.id === active.id);
            if (!t) return "";
            if (!over)
              return `Task "${t.title}" returned to ${STATUS_META[t.status].label}.`;
            const label = STATUS_META[over.id as TaskStatus]?.label;
            return label
              ? `Task "${t.title}" moved to ${label}.`
              : `Task "${t.title}" dropped.`;
          },
          onDragCancel: ({ active }) => {
            const t = tasks.find((x) => x.id === active.id);
            return t ? `Cancelled dragging "${t.title}".` : "Cancelled drag.";
          },
        },
        screenReaderInstructions: {
          draggable:
            "To pick up a task, press space or enter. Use arrow keys to move it between status columns. Press space again to drop, or escape to cancel.",
        },
      }}
    >
      <motion.div
        variants={stagger(0.08)}
        initial="hidden"
        animate="visible"
        className="grid gap-4 md:grid-cols-3"
      >
        {STATUSES.map((status) => {
          const column = grouped[status];
          return (
            <Column key={status} status={status} count={column.length}>
              <AnimatePresence mode="popLayout" initial={false}>
                {column.length === 0 ? (
                  <motion.p
                    key="empty"
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-lg border border-dashed bg-background/40 px-3 py-6 text-center text-xs text-muted-foreground"
                  >
                    Drop tasks here
                  </motion.p>
                ) : (
                  column.map((t) => (
                    <motion.div
                      key={t.id}
                      layout
                      variants={cardVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                    >
                      <DraggableCard task={t}>
                        <TaskCard
                          task={t}
                          users={users}
                          canManage={canManage}
                          onEdit={onEdit}
                          onDelete={onDelete}
                          onStatusChange={onStatusChange}
                        />
                      </DraggableCard>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </Column>
          );
        })}
      </motion.div>
      <DragOverlay
        dropAnimation={{ duration: 200, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }}
      >
        {activeTask && (
          <div className="rotate-[1.5deg] scale-[1.02] shadow-(--shadow-lift)">
            <TaskCard
              task={activeTask}
              users={users}
              canManage={canManage}
              onEdit={onEdit}
              onDelete={onDelete}
              onStatusChange={onStatusChange}
            />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
