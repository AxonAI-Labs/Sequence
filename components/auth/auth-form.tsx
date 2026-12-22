"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import type { AuthState } from "@/lib/actions/auth";
import { attempt } from "@/lib/actions/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Field = {
  name: "email" | "password";
  label: string;
  autoComplete: string;
  hint?: string;
};

type AuthFormProps = {
  title: string;
  description: string;
  fields: Field[];
  submitLabel: string;
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  initialError?: string;
};

export function AuthForm({
  title,
  description,
  fields,
  submitLabel,
  action,
  initialError,
}: AuthFormProps) {
  const [state, formAction, isPending] = useActionState<AuthState, FormData>(
    (previous, formData) => attempt(action(previous, formData)),
    { error: initialError },
  );

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {fields.map(({ name, label, autoComplete, hint }) => {
        const error = state.fieldErrors?.[name]?.[0];
        const note = error ?? hint;
        return (
          <div key={name} className="flex flex-col gap-2">
            <Label htmlFor={name}>{label}</Label>
            <Input
              id={name}
              name={name}
              type={name}
              autoComplete={autoComplete}
              defaultValue={name === "email" ? state.email : undefined}
              aria-invalid={Boolean(error)}
              aria-describedby={note ? `${name}-note` : undefined}
              className="h-10"
              required
            />
            {note && (
              <p
                id={`${name}-note`}
                role={error ? "alert" : undefined}
                className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}
              >
                {note}
              </p>
            )}
          </div>
        );
      })}

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="rounded-md border bg-secondary px-3 py-2.5 text-sm">
          {state.message}
        </p>
      )}

      <Button type="submit" size="lg" disabled={isPending}>
        {isPending && <LoaderCircle className="animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
