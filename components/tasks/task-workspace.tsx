"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { attempt, type ActionResult } from "@/lib/actions/result";
import { clearCompleted, deleteTask, updateTask } from "@/lib/actions/tasks";
import {
  applyTaskChange,
  countOpen,
  filterTasks,
  taskFilters,
  toDateString,
  type Task,
  type TaskChange,
  type TaskFilter,
  type TaskView,
} from "@/lib/tasks";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ListMenu } from "@/components/lists/list-menu";
import { AddTaskForm } from "@/components/tasks/add-task-form";
import { TaskItem } from "@/components/tasks/task-item";
import { ViewSwitcher } from "@/components/tasks/view-switcher";
import { Button } from "@/components/ui/button";

type TaskWorkspaceProps = {
  list: { id: string; name: string };
  tasks: Task[];
  savedView: TaskView;
};

const oneYear = 60 * 60 * 24 * 365;

// The server cannot know the visitor's date, so relative labels appear once the page is live.
// The date is checked every minute, and at once on returning to the tab because browsers slow
// timers in the background. React re-renders only when it has actually changed.
function subscribeToDate(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}
const getToday = () => toDateString(new Date());
const getServerToday = () => null;

export function TaskWorkspace({ list, tasks: savedTasks, savedView }: TaskWorkspaceProps) {
  const router = useRouter();
  const [view, setView] = useState(savedView);
  const [tasks, applyOptimistic] = useOptimistic(savedTasks, applyTaskChange);
  const today = useSyncExternalStore(subscribeToDate, getToday, getServerToday);
  const [filter, setFilter] = useState<TaskFilter>("All");
  const [error, setError] = useState<string>();
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [, startTransition] = useTransition();
  const tasksRef = useRef<HTMLElement>(null);

  const openCount = countOpen(tasks);
  const doneCount = tasks.length - openCount;
  const visibleTasks = filterTasks(tasks, filter);

  function changeView(nextView: TaskView) {
    setView(nextView);
    document.cookie = `view=${nextView}; path=/; max-age=${oneYear}; samesite=lax`;
    // Discards visited lists that were rendered with the previous layout.
    router.refresh();
  }

  /** Shows a change immediately; React restores the saved tasks if the action fails. */
  function change(taskChange: TaskChange, action: () => Promise<ActionResult>) {
    setError(undefined);
    startTransition(async () => {
      applyOptimistic(taskChange);
      const result = await attempt(action());
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{list.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {openCount} open {openCount === 1 ? "task" : "tasks"}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <ViewSwitcher view={view} onChange={changeView} />
          <ListMenu list={list} />
        </div>
      </header>

      <AddTaskForm listId={list.id} onAdded={() => filter !== "Open" && setFilter("All")} />

      <section ref={tasksRef} tabIndex={-1} aria-label="Tasks" className="outline-none">
        {tasks.length > 0 && (
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-2 border-b pb-2">
            <div role="group" aria-label="Filter tasks" className="flex gap-1">
              {taskFilters.map((option) => (
                <Button
                  key={option}
                  variant={option === filter ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={option === filter}
                  onClick={() => setFilter(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
            {doneCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => setIsConfirmingClear(true)}
              >
                Clear completed
              </Button>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="pt-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {visibleTasks.length > 0 ? (
          <ul className={view === "cards" ? "grid gap-3 pt-4 sm:grid-cols-2" : "divide-y"}>
            {visibleTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                today={today}
                view={view}
                onChange={(patch) =>
                  change({ id: task.id, patch }, () => updateTask(task.id, patch))
                }
                onSave={(input) => updateTask(task.id, input)}
                onDelete={() => {
                  change({ id: task.id, patch: null }, () => deleteTask(task.id));
                  // The focused button disappears with the task, so keep keyboard users in place.
                  tasksRef.current?.focus();
                }}
              />
            ))}
          </ul>
        ) : (
          <EmptyState filter={filter} hasTasks={tasks.length > 0} />
        )}
      </section>

      <ConfirmDialog
        open={isConfirmingClear}
        onOpenChange={setIsConfirmingClear}
        title="Clear completed tasks?"
        description={`${doneCount} completed ${doneCount === 1 ? "task" : "tasks"} will be permanently deleted.`}
        confirmLabel="Clear completed"
        onConfirm={() => clearCompleted(list.id)}
      />
    </div>
  );
}

function EmptyState({ filter, hasTasks }: { filter: TaskFilter; hasTasks: boolean }) {
  const [title, detail] = !hasTasks
    ? ["Nothing here yet", "Add your first task above and press Enter."]
    : filter === "Open"
      ? ["All done", "Every task in this list is complete."]
      : filter === "Due"
        ? ["Nothing due", "Open tasks with a due date appear here, soonest first."]
        : ["No completed tasks", "Tasks you complete will appear here."];

  return (
    <div className="py-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}
