import type { TaskInput, TaskPatch } from "./validations";

export type Task = TaskInput & { id: string; is_done: boolean };

export const taskFilters = ["All", "Open", "Due", "Done"] as const;
export type TaskFilter = (typeof taskFilters)[number];

export type TaskView = "list" | "cards";

/** A pending edit to one task; a null patch removes it. */
export type TaskChange = { id: string; patch: TaskPatch | null };

export function applyTaskChange(tasks: Task[], { id, patch }: TaskChange) {
  return patch === null
    ? tasks.filter((task) => task.id !== id)
    : tasks.map((task) => (task.id === id ? { ...task, ...patch } : task));
}

export function filterTasks(tasks: Task[], filter: TaskFilter) {
  if (filter === "All") return tasks;
  if (filter === "Due") {
    return tasks
      .filter((task) => !task.is_done && task.due_on)
      .sort((a, b) => a.due_on!.localeCompare(b.due_on!));
  }
  return tasks.filter((task) => task.is_done === (filter === "Done"));
}

export function countOpen(tasks: Task[]) {
  return tasks.filter((task) => !task.is_done).length;
}

/** Formats a moment as the calendar date in the device's own time zone. */
export function toDateString(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Describes a due date relative to today, or as a plain date when today is not known. */
export function describeDueDate({ due_on, is_done }: Task, today: string | null) {
  if (!due_on) return null;

  const date = new Date(`${due_on}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: today?.slice(0, 4) === due_on.slice(0, 4) ? undefined : "numeric",
    timeZone: "UTC",
  });
  if (!today || is_done) return { label: date, isOverdue: false };
  if (due_on < today) return { label: `Overdue · ${date}`, isOverdue: true };

  const daysLeft = (Date.parse(due_on) - Date.parse(today)) / 86_400_000;
  return { label: ["Today", "Tomorrow"][daysLeft] ?? date, isOverdue: false };
}
