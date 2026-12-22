"use client";

import { useState, useTransition, type FormEvent } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { attempt } from "@/lib/actions/result";
import { addTask } from "@/lib/actions/tasks";
import type { TaskInput } from "@/lib/validations";
import { TaskPanel } from "@/components/tasks/task-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Enter adds a task with just a title; the button opens the full form. */
export function AddTaskForm({ listId, onAdded }: { listId: string; onAdded: () => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const draft: TaskInput = { text, description: "", due_on: null };

  async function add(input: TaskInput) {
    const result = await addTask(listId, input);
    if (!result.error) {
      setText("");
      onAdded();
    }
    return result;
  }

  function quickAdd(event: FormEvent) {
    event.preventDefault();
    if (isPending) return;
    startTransition(async () => setError((await attempt(add(draft))).error));
  }

  return (
    <>
      <form onSubmit={quickAdd}>
        <div className="flex gap-2">
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            readOnly={isPending}
            maxLength={500}
            placeholder="Add a task"
            autoComplete="off"
            enterKeyHint="done"
            aria-label="New task"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "new-task-error" : undefined}
            className="h-10"
          />
          <Button
            type="button"
            size="lg"
            disabled={isPending}
            onClick={() => {
              setError(undefined);
              setIsPanelOpen(true);
            }}
          >
            {isPending ? <LoaderCircle className="animate-spin" /> : <Plus />}
            Add
          </Button>
        </div>
        {error && (
          <p id="new-task-error" role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
      <TaskPanel
        open={isPanelOpen}
        onOpenChange={setIsPanelOpen}
        title="Add task"
        submitLabel="Add task"
        initial={draft}
        onSubmit={add}
      />
    </>
  );
}
