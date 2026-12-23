"use server";

import type { AuthError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient, requireEmailLinkUser } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  loginSchema,
  signupSchema,
  updatePasswordSchema,
} from "@/lib/validations";

export type AuthState = {
  error?: string;
  message?: string;
  email?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
};

export async function login(_state: AuthState, formData: FormData): Promise<AuthState> {
  const form = parseForm(loginSchema, formData);
  if (!form.success) return form.state;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(form.data);
  if (error) return { error: describe(error), email: form.data.email };

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(_state: AuthState, formData: FormData): Promise<AuthState> {
  const form = parseForm(signupSchema, formData);
  if (!form.success) return form.state;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(form.data);
  if (error) return { error: describe(error), email: form.data.email };

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }
  // Worded for new and existing addresses alike, so the form cannot be used to discover accounts.
  return {
    message: `Check ${form.data.email} for a confirmation link. If you already have an account, log in or reset your password instead.`,
  };
}

export async function requestPasswordReset(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const form = parseForm(forgotPasswordSchema, formData);
  if (!form.success) return form.state;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(form.data.email);
  if (error) return { error: describe(error), email: form.data.email };

  return { message: `If ${form.data.email} has an account, a reset link is on its way.` };
}

export async function updatePassword(_state: AuthState, formData: FormData): Promise<AuthState> {
  const { supabase } = await requireEmailLinkUser();
  const form = parseForm(updatePasswordSchema, formData);
  if (!form.success) return form.state;

  const { error } = await supabase.auth.updateUser(form.data);
  if (error) return { error: describe(error) };

  await supabase.auth.signOut({ scope: "others" });
  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/login");
}

function parseForm<T extends z.ZodType>(schema: T, formData: FormData) {
  const values = Object.fromEntries(formData);
  const result = schema.safeParse(values);
  if (result.success) return { success: true as const, data: result.data };

  const state: AuthState = {
    fieldErrors: z.flattenError(result.error).fieldErrors,
    email: typeof values.email === "string" ? values.email : undefined,
  };
  return { success: false as const, state };
}

function describe(error: AuthError) {
  switch (error.code) {
    case "invalid_credentials":
      return "Incorrect email or password.";
    case "email_not_confirmed":
      return "Confirm your email address first, using the link we sent you.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Log in instead.";
    case "email_address_invalid":
      return "This email address cannot be used. Try another one.";
    case "weak_password":
      return "Choose a stronger password.";
    case "same_password":
      return "Choose a password different from your current one.";
    case "reauthentication_needed":
      return "For your security, request a new reset link and try again.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Wait a few minutes and try again.";
    default:
      return "Something went wrong. Try again.";
  }
}
