"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import {
  idSchema,
  taskPatchSchema,
  taskSchema,
  type TaskInput,
  type TaskPatch,
} from "@/lib/validations";
import type { ActionResult } from "./result";

const missingTask = "This task no longer exists.";

export async function addTask(listId: string, input: TaskInput): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsedTask = taskSchema.safeParse(input);
  if (!parsedTask.success) return { error: parsedTask.error.issues[0]?.message };
  const parsedId = idSchema.safeParse(listId);
  if (!parsedId.success) return { error: "This list no longer exists." };

  const { error } = await supabase
    .from("items")
    .insert({ list_id: parsedId.data, ...parsedTask.data });
  if (error) return { error: "Could not add the task. Try again." };

  revalidatePath("/", "layout");
  return {};
}

export async function updateTask(id: string, patch: TaskPatch): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsedPatch = taskPatchSchema.safeParse(patch);
  if (!parsedPatch.success) return { error: parsedPatch.error.issues[0]?.message };
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { error: missingTask };

  const { data, error } = await supabase
    .from("items")
    .update(parsedPatch.data)
    .eq("id", parsedId.data)
    .select("id");
  if (error) return { error: "Could not update the task. Try again." };

  revalidatePath("/", "layout");
  return data.length === 0 ? { error: missingTask } : {};
}

export async function deleteTask(id: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { error: missingTask };

  const { error } = await supabase.from("items").delete().eq("id", parsed.data);
  if (error) return { error: "Could not delete the task. Try again." };

  revalidatePath("/", "layout");
  return {};
}

export async function clearCompleted(listId: string): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const parsed = idSchema.safeParse(listId);
  if (!parsed.success) return { error: "This list no longer exists." };

  const { error } = await supabase
    .from("items")
    .delete()
    .eq("list_id", parsed.data)
    .eq("is_done", true);
  if (error) return { error: "Could not clear completed tasks. Try again." };

  revalidatePath("/", "layout");
  return {};
}
