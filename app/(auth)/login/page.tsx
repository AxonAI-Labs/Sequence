import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { login } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <>
      <AuthForm
        title="Log in"
        description="Organise your tasks. Simplify your workflow."
        fields={[
          { name: "email", label: "Email", autoComplete: "email" },
          { name: "password", label: "Password", autoComplete: "current-password" },
        ]}
        submitLabel="Log in"
        action={login}
        initialError={
          error === "link"
            ? "That link is invalid or has expired. Log in, or request a new one."
            : undefined
        }
      />
      <div className="flex flex-col gap-2 text-sm text-muted-foreground">
        <p>
          New to Sequence?{" "}
          <Link href="/signup" className="font-medium text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </p>
        <p>
          <Link href="/forgot-password" className="underline underline-offset-4">
            Forgot your password?
          </Link>
        </p>
      </div>
    </>
  );
}
