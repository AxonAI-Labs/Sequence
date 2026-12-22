import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../lib/supabase/database.types";

export const mailUrl = "http://127.0.0.1:55424";

/**
 * Reads connection details from the running local stack. Tests never accept a URL from the
 * environment, so they cannot be pointed at a hosted project by mistake.
 */
export function localSupabase() {
  const output = execFileSync("pnpm", ["exec", "supabase", "status", "--output", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const status = JSON.parse(output.slice(output.indexOf("{")));
  return {
    url: status.API_URL as string,
    publishableKey: status.PUBLISHABLE_KEY as string,
    secretKey: status.SECRET_KEY as string,
  };
}

export function newClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
