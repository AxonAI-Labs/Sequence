import { unstable_rethrow } from "next/navigation";

export type ActionResult = { error?: string };

/** Awaits a Server Action, turning a failed request into an error the interface can show. */
export async function attempt<T extends ActionResult>(call: Promise<T>): Promise<T | ActionResult> {
  try {
    return await call;
  } catch (error) {
    unstable_rethrow(error);
    return { error: "Could not reach the server. Check your connection and try again." };
  }
}
