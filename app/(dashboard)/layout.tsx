import { MobileHeader } from "@/components/lists/mobile-header";
import { Sidebar } from "@/components/lists/sidebar";
import { requireUser } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: LayoutProps<"/">) {
  const { supabase, email } = await requireUser();

  // The filter applies to the embedded items, so every list is returned with its open count.
  const { data, error } = await supabase
    .from("lists")
    .select("id, name, items(count)")
    .eq("items.is_done", false)
    .order("created_at");
  if (error) throw new Error("Could not load lists");

  const lists = data.map(({ id, name, items }) => ({ id, name, openCount: items[0]?.count ?? 0 }));

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r bg-sidebar md:block">
        <Sidebar lists={lists} email={email} />
      </aside>
      <div className="min-w-0">
        <MobileHeader lists={lists} email={email} />
        <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-8 md:py-16">{children}</main>
      </div>
    </div>
  );
}
