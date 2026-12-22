import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
import { requireUser } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validations";

const getList = cache(async (id: string) => {
  const { supabase } = await requireUser();
  if (!idSchema.safeParse(id).success) notFound();

  const { data, error } = await supabase
    .from("lists")
    .select("id, name, items(id, text, description, is_done, due_on)")
    .eq("id", id)
    .order("created_at", { referencedTable: "items" })
    .maybeSingle();
  if (error) throw new Error("Could not load the list");
  if (!data) notFound();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/lists/[id]">): Promise<Metadata> {
  return { title: (await getList((await params).id)).name };
}

export default async function ListPage({ params }: PageProps<"/lists/[id]">) {
  const { id, name, items } = await getList((await params).id);
  const savedView = (await cookies()).get("view")?.value === "cards" ? "cards" : "list";

  return <TaskWorkspace key={id} list={{ id, name }} tasks={items} savedView={savedView} />;
}
