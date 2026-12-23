import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Database } from "./database.types";
import { cookieOptions, supabaseEnv } from "./config";

export async function createClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();

  return createServerClient<Database>(url, key, {
    cookieOptions,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies; proxy.ts has already refreshed the session.
        }
      },
    },
  });
}

/** Returns an authenticated client, or redirects to the login page. */
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");

  const usedEmailLink = data.claims.amr?.some(
    (entry) => typeof entry !== "string" && entry.method === "otp",
  );
  return { supabase, email: data.claims.email ?? "", usedEmailLink };
}

/**
 * Like requireUser, but only for sessions opened from an emailed link. Knowing the password of a
 * shared account, such as the demonstration one, is therefore not enough to change it.
 */
export async function requireEmailLinkUser() {
  const user = await requireUser();
  if (!user.usedEmailLink) redirect("/");
  return user;
}
