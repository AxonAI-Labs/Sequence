"use client";

import { useState, useTransition, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { attempt, type ActionResult } from "@/lib/actions/result";
import type { TaskInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

type TaskFormProps = {
  initial: TaskInput;
  submitLabel: string;
  onSubmit: (input: TaskInput) => Promise<ActionResult>;
  onDone: () => void;
};

type TaskPanelProps = Omit<TaskFormProps, "onDone"> & {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function TaskPanel({ title, open, onOpenChange, ...form }: TaskPanelProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>Only the title is required.</SheetDescription>
        </SheetHeader>
        <TaskForm {...form} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}

// Mounted with the panel's content, so its state starts fresh each time the panel opens.
function TaskForm({ initial, submitLabel, onSubmit, onDone }: TaskFormProps) {
  const [dueOn, setDueOn] = useState(initial.due_on ?? "");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await attempt(
        onSubmit({
          text: String(formData.get("title")),
          description: String(formData.get("description")),
          due_on: dueOn || null,
        }),
      );
      if (result.error) setError(result.error);
      else onDone();
    });
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="task-title">Title</Label>
          <Input
            id="task-title"
            name="title"
            defaultValue={initial.text}
            maxLength={500}
            autoComplete="off"
            aria-required="true"
            className="h-10"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="task-description">Description</Label>
          <Textarea
            id="task-description"
            name="description"
            defaultValue={initial.description}
            maxLength={2000}
            className="min-h-32"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="task-due-on">Due date</Label>
          <div className="flex gap-2">
            <Input
              id="task-due-on"
              type="date"
              value={dueOn}
              onChange={(event) => setDueOn(event.target.value)}
              max="9999-12-31"
              className="h-10"
            />
            {dueOn && (
              <Button type="button" variant="outline" size="lg" onClick={() => setDueOn("")}>
                Remove date
              </Button>
            )}
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <SheetFooter className="border-t">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending && <LoaderCircle className="animate-spin" />}
          {submitLabel}
        </Button>
      </SheetFooter>
    </form>
  );
}
