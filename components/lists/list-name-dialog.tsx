"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { attempt, type ActionResult } from "@/lib/actions/result";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ListNameFormProps = {
  submitLabel: string;
  currentName?: string;
  onSubmit: (name: string) => Promise<ActionResult>;
  onDone: () => void;
};

type ListNameState = ActionResult & { name?: string };

type ListNameDialogProps = Omit<ListNameFormProps, "onDone"> & {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ListNameDialog({ title, open, onOpenChange, ...form }: ListNameDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Choose a short, recognisable name.</DialogDescription>
        </DialogHeader>
        <ListNameForm {...form} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Mounted with the dialog's content, so its state starts fresh each time the dialog opens.
function ListNameForm({ submitLabel, currentName, onSubmit, onDone }: ListNameFormProps) {
  const [state, formAction, isPending] = useActionState<ListNameState, FormData>(
    async (_previous, formData) => {
      const name = String(formData.get("name"));
      const { error } = await attempt(onSubmit(name));
      if (!error) onDone();
      return { error, name };
    },
    { name: currentName },
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="list-name">List name</Label>
        <Input
          id="list-name"
          name="name"
          defaultValue={state.name}
          maxLength={100}
          autoComplete="off"
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? "list-name-error" : undefined}
          className="h-10"
        />
        {state.error && (
          <p id="list-name-error" role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="submit" disabled={isPending}>
          {isPending && <LoaderCircle className="animate-spin" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
