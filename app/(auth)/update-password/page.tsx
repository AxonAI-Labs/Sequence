import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { updatePassword } from "@/lib/actions/auth";
import { requireEmailLinkUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function UpdatePasswordPage() {
  const { email } = await requireEmailLinkUser();

  return (
    <AuthForm
      title="Choose a new password"
      description={`For ${email}. Your other sessions will be logged out.`}
      fields={[
        {
          name: "password",
          label: "New password",
          autoComplete: "new-password",
          hint: "At least 8 characters.",
        },
      ]}
      submitLabel="Save password"
      action={updatePassword}
    />
  );
}
