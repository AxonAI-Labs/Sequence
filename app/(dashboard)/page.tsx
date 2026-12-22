import { redirect } from "next/navigation";
import { CreateListButton } from "@/components/lists/create-list-button";
import { requireUser } from "@/lib/supabase/server";

export default async function HomePage() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("lists")
    .select("id")
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Could not load lists");
  if (data) redirect(`/lists/${data.id}`);

  return (
    <div className="flex flex-col items-start gap-4 pt-8">
      <h1 className="text-2xl font-semibold tracking-tight">Create your first list</h1>
      <p className="max-w-md text-muted-foreground">
        Lists keep related tasks together. Start with a project, a routine or simply today.
      </p>
      <CreateListButton>Create a list</CreateListButton>
    </div>
  );
}
