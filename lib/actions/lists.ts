"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { idSchema, listNameSchema } from "@/lib/validations";
import type { ActionResult } from "./result";

const missingList = "This list no longer exists.";

export async function createList(name: string): Promise<ActionResult & { id?: string }> {
  const { supabase } = await requireUser();
  const parsed = listNameSchema.safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { data, error } = await supabase
    .from("lists")
    .insert({ name: parsed.data })
    .select("id")
    .single();
  if (error) return { error: "Could not create the list. Try again." };

  revalidatePath("/", "layout");
  return { id: data.id };
}

export async function renameList(id: string, name: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsedName = listNameSchema.safeParse(name);
  if (!parsedName.success) return { error: parsedName.error.issues[0]?.message };
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { error: missingList };

  const { data, error } = await supabase
    .from("lists")
    .update({ name: parsedName.data })
    .eq("id", parsedId.data)
    .select("id");
  if (error) return { error: "Could not rename the list. Try again." };
  if (data.length === 0) return { error: missingList };

  revalidatePath("/", "layout");
  return {};
}

export async function deleteList(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { error: missingList };

  const { error } = await supabase.from("lists").delete().eq("id", parsed.data);
  if (error) return { error: "Could not delete the list. Try again." };

  revalidatePath("/", "layout");
  redirect("/");
}
