import type { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const confirmSchema = z.object({
  token_hash: z.string().min(1),
  type: z.enum(["email", "recovery"]),
});

/** Completes the links sent in confirmation and password-reset emails. */
export async function GET(request: NextRequest) {
  const params = confirmSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!params.success) redirect("/login?error=link");

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp(params.data);
  if (error) redirect("/login?error=link");

  redirect(params.data.type === "recovery" ? "/update-password" : "/");
}
