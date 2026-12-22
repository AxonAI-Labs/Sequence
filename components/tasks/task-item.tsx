"use client";

import { useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { CalendarDays, SquarePen, Trash2 } from "lucide-react";
import type { ActionResult } from "@/lib/actions/result";
import { describeDueDate, type Task, type TaskView } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { taskTextSchema, type TaskInput, type TaskPatch } from "@/lib/validations";
import { TaskPanel } from "@/components/tasks/task-panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

type TaskItemProps = {
  task: Task;
  today: string | null;
  view: TaskView;
  /** Applies a small change straight away. */
  onChange: (patch: TaskPatch) => void;
  /** Saves the full form, which stays open until the server has answered. */
  onSave: (input: TaskInput) => Promise<ActionResult>;
  onDelete: () => void;
};

export function TaskItem({ task, today, view, onChange, onSave, onDelete }: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const isCard = view === "cards";
  const due = describeDueDate(task, today);
  const textRef = useRef<HTMLButtonElement>(null);

  function save(text: string) {
    setIsEditing(false);
    if (text !== task.text) onChange({ text });
  }

  /** Returns keyboard focus to the task once its editor has closed. */
  function closeEditor() {
    flushSync(() => setIsEditing(false));
    textRef.current?.focus();
  }

  return (
    <li
      className={cn(
        "flex min-h-12 gap-1",
        // The actions take a full row of their own, held at the bottom of the card.
        isCard ? "flex-wrap content-between items-start rounded-lg border p-2" : "items-center",
      )}
    >
      <label className="flex size-10 shrink-0 cursor-pointer items-center justify-center">
        <Checkbox
          checked={task.is_done}
          onCheckedChange={(checked) => onChange({ is_done: checked === true })}
          aria-label={`Complete “${task.text}”`}
          className="size-5 border-muted-foreground/80"
        />
      </label>

      <div className="min-w-0 flex-1">
        {isEditing ? (
          <TaskEditor
            text={task.text}
            onSave={save}
            onClose={closeEditor}
          />
        ) : (
          <button
            ref={textRef}
            type="button"
            onClick={() => setIsEditing(true)}
            title="Edit task"
            className={cn(
              "block w-full rounded-md px-2 py-2.5 text-left text-base break-words outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm",
              task.is_done && "text-muted-foreground line-through",
            )}
          >
            <span className="sr-only">Edit </span>
            {task.text}
          </button>
        )}
        {task.description && (
          <p className={cn(
              "mb-1.5 px-2 text-sm break-words whitespace-pre-line text-muted-foreground",
              isCard ? "line-clamp-4" : "line-clamp-2",
            )}>
            {task.description}
          </p>
        )}
        {due && (
          <button
            type="button"
            onClick={() => setIsPanelOpen(true)}
            title="Change due date"
            className={cn(
              "mb-1.5 flex min-h-6 items-center gap-1.5 rounded-md px-2 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
              due.isOverdue && "font-medium text-destructive hover:text-destructive",
            )}
          >
            <CalendarDays className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Due </span>
            {due.label}
          </button>
        )}
      </div>

      <div className={cn("flex shrink-0 gap-1", isCard && "w-full justify-end")}>
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={() => setIsPanelOpen(true)}
          aria-label={`Edit details of “${task.text}”`}
          title="Edit details"
          className="text-muted-foreground"
        >
          <SquarePen />
        </Button>
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={onDelete}
          aria-label={`Delete “${task.text}”`}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 />
        </Button>
      </div>

      <TaskPanel
        open={isPanelOpen}
        onOpenChange={setIsPanelOpen}
        title="Edit task"
        submitLabel="Save"
        initial={task}
        onSubmit={onSave}
      />
    </li>
  );
}

type TaskEditorProps = { text: string; onSave: (text: string) => void; onClose: () => void };

function TaskEditor({ text, onSave, onClose }: TaskEditorProps) {
  const [value, setValue] = useState(text);
  const [error, setError] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = taskTextSchema.safeParse(value);
    if (!result.success) return setError(result.error.issues[0]?.message);
    onClose();
    onSave(result.data);
  }

  /** Leaving the field keeps a valid edit and discards an empty one. */
  function saveOnBlur() {
    const result = taskTextSchema.safeParse(value);
    onSave(result.success ? result.data : text);
  }

  return (
    <form onSubmit={submit} className="py-1">
      <Input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={500}
        autoFocus
        autoComplete="off"
        enterKeyHint="done"
        aria-label="Task text"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "task-text-error" : undefined}
        onBlur={saveOnBlur}
        onKeyDown={(event) => event.key === "Escape" && onClose()}
        className="px-2"
      />
      {error && (
        <p id="task-text-error" role="alert" className="mt-1 px-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
