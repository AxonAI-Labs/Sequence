import type { CookieOptionsWithName } from "@supabase/ssr";

export function supabaseEnv() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY must be set. See .env.example.");
  }
  return { url, key };
}

// Supabase is only ever called from the server, so scripts never need to read the session.
export const cookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
