// Creates the demonstration account if needed and resets its lists to the sample data.
import { createClient } from "@supabase/supabase-js";

const sampleLists = [
  {
    name: "Project Planning",
    done: ["Define project requirements", "Review database schema"],
    open: ["Finalise interface design", "Conduct security testing"],
  },
  {
    name: "Personal Productivity",
    done: ["Review weekly goals"],
    open: ["Organise meeting notes", "Prepare tomorrow's schedule"],
  },
  {
    name: "NeuroBook Development",
    done: ["Review project documentation"],
    open: ["Prepare development milestones", "Schedule team review"],
  },
];

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See .env.demo.example.`);
  return value;
}

const url = required("SUPABASE_URL");
const email = required("DEMO_EMAIL");
const password = required("DEMO_PASSWORD");
const options = { auth: { persistSession: false, autoRefreshToken: false } };

const admin = createClient(url, required("SUPABASE_SECRET_KEY"), options);
const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (created.error && created.error.code !== "email_exists") throw created.error;

// Everything else runs as the demonstration user, so RLS limits it to that account's data.
const demo = createClient(url, required("SUPABASE_PUBLISHABLE_KEY"), options);
const { error } = await demo.auth.signInWithPassword({ email, password });
if (error) throw error;

await demo.from("lists").delete().not("id", "is", null).throwOnError();

// Rows are listed by creation time, so each one gets a distinct timestamp in sample order.
let time = Date.now() - 60 * 60 * 1000;
const nextTimestamp = () => new Date((time += 1000)).toISOString();

for (const { name, done, open } of sampleLists) {
  const { data: list } = await demo
    .from("lists")
    .insert({ name, created_at: nextTimestamp() })
    .select("id")
    .single()
    .throwOnError();
  const items = [...done, ...open].map((text) => ({
    list_id: list.id,
    text,
    is_done: done.includes(text),
    created_at: nextTimestamp(),
  }));
  await demo.from("items").insert(items).throwOnError();
}

console.log(`Demonstration account ready with ${sampleLists.length} lists.`);
