import { expect, it } from "vitest";
import { applyTaskChange, countOpen, describeDueDate, filterTasks, type Task } from "@/lib/tasks";

const tasks: Task[] = [
  { id: "a", text: "Draft agenda", description: "", is_done: false, due_on: "2026-03-09" },
  { id: "b", text: "Book room", description: "", is_done: true, due_on: "2026-03-01" },
  { id: "c", text: "Send invites", description: "", is_done: false, due_on: "2026-03-02" },
];
const ids = (list: Task[]) => list.map((task) => task.id);

it("filters tasks by completion", () => {
  expect(ids(filterTasks(tasks, "All"))).toEqual(["a", "b", "c"]);
  expect(ids(filterTasks(tasks, "Open"))).toEqual(["a", "c"]);
  expect(ids(filterTasks(tasks, "Due"))).toEqual(["c", "a"]);
  expect(ids(filterTasks(tasks, "Done"))).toEqual(["b"]);
});

it("completes and reopens a task, keeping the open count accurate", () => {
  const completed = applyTaskChange(tasks, { id: "a", patch: { is_done: true } });
  expect(countOpen(completed)).toBe(1);

  const reopened = applyTaskChange(completed, { id: "a", patch: { is_done: false } });
  expect(countOpen(reopened)).toBe(2);
  expect(reopened).toEqual(tasks);
});

it("edits and removes only the matching task", () => {
  const edited = applyTaskChange(tasks, { id: "c", patch: { text: "Send the invites" } });
  expect(edited.map((task) => task.text)).toEqual(["Draft agenda", "Book room", "Send the invites"]);
  expect(ids(applyTaskChange(tasks, { id: "b", patch: null }))).toEqual(["a", "c"]);
});

it.each([
  ["2026-02-28", false, "Overdue · 28 Feb", true],
  ["2026-03-01", false, "Today", false],
  ["2026-03-02", false, "Tomorrow", false],
  ["2026-03-03", false, "3 Mar", false],
  ["2027-01-14", false, "14 Jan 2027", false],
  ["2026-02-28", true, "28 Feb", false],
])("describes a due date of %s (done: %s) as %s", (due_on, is_done, label, isOverdue) => {
  const task: Task = { id: "a", text: "Draft agenda", description: "", is_done, due_on };
  expect(describeDueDate(task, "2026-03-01")).toEqual({ label, isOverdue });
});

it("has nothing to describe without a due date", () => {
  const task: Task = { id: "a", text: "Draft agenda", description: "", is_done: false, due_on: null };
  expect(describeDueDate(task, "2026-03-01")).toBeNull();
});
