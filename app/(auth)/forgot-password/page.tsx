import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { requestPasswordReset } from "@/lib/actions/auth";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthForm
        title="Reset your password"
        description="Enter your email and we will send you a reset link."
        fields={[{ name: "email", label: "Email", autoComplete: "email" }]}
        submitLabel="Send reset link"
        action={requestPasswordReset}
      />
      <p className="text-sm text-muted-foreground">
        <Link href="/login" className="underline underline-offset-4">
          Back to log in
        </Link>
      </p>
    </>
  );
}
