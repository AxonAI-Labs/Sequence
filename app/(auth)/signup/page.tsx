import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { signup } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <>
      <AuthForm
        title="Create an account"
        description="Organise your tasks. Simplify your workflow."
        fields={[
          { name: "email", label: "Email", autoComplete: "email" },
          {
            name: "password",
            label: "Password",
            autoComplete: "new-password",
            hint: "At least 8 characters.",
          },
        ]}
        submitLabel="Create account"
        action={signup}
      />
      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </>
  );
}
