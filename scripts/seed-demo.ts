// Creates the demonstration account if needed, then resets its password and lists.
import { createClient } from "@supabase/supabase-js";
import { toDateString } from "../lib/tasks.ts";

type SampleTask = { text: string; description?: string; dueInDays?: number; isDone?: boolean };

// Due dates count from the day the script runs, so the sample always looks current.
const sampleLists: { name: string; tasks: SampleTask[] }[] = [
  {
    name: "Project Planning",
    tasks: [
      {
        text: "Define project requirements",
        description: "Agree the scope, the must-have features and what is out of scope.",
        dueInDays: -7,
        isDone: true,
      },
      { text: "Review database schema", dueInDays: -3, isDone: true },
      {
        text: "Finalise interface design",
        description: "Check spacing, colour contrast and the mobile layout before sign-off.",
        dueInDays: -1,
      },
      {
        text: "Conduct security testing",
        description: "Confirm that:\n- each account sees only its own lists\n- logged-out visitors see nothing",
        dueInDays: 3,
      },
    ],
  },
  {
    name: "Personal Productivity",
    tasks: [
      { text: "Review weekly goals", isDone: true },
      {
        text: "Organise meeting notes",
        description: "Group them by project and turn any actions into tasks.",
      },
      { text: "Prepare tomorrow's schedule", dueInDays: 0 },
    ],
  },
  {
    name: "NeuroBook Development",
    tasks: [
      { text: "Review project documentation", dueInDays: -2, isDone: true },
      {
        text: "Prepare development milestones",
        description: "Outline the next three releases with a target date for each.",
        dueInDays: 30,
      },
      { text: "Schedule team review", dueInDays: 1 },
    ],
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
if (created.error?.code === "email_exists") {
  // Generating a link sends no email; it is the direct way to look a user up by address.
  const existing = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (existing.error) throw existing.error;
  const reset = await admin.auth.admin.updateUserById(existing.data.user.id, { password });
  if (reset.error) throw reset.error;
} else if (created.error) {
  throw created.error;
}

// Everything else runs as the demonstration user, so RLS limits it to that account's data.
const demo = createClient(url, required("SUPABASE_PUBLISHABLE_KEY"), options);
const { error } = await demo.auth.signInWithPassword({ email, password });
if (error) throw error;

await demo.from("lists").delete().not("id", "is", null).throwOnError();

// Rows are listed by creation time, so each one gets a distinct timestamp in sample order.
let time = Date.now() - 60 * 60 * 1000;
const nextTimestamp = () => new Date((time += 1000)).toISOString();

function dateFromToday(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

for (const { name, tasks } of sampleLists) {
  const { data: list } = await demo
    .from("lists")
    .insert({ name, created_at: nextTimestamp() })
    .select("id")
    .single()
    .throwOnError();
  const items = tasks.map(({ text, description = "", dueInDays, isDone = false }) => ({
    list_id: list.id,
    text,
    description,
    due_on: dueInDays === undefined ? null : dateFromToday(dueInDays),
    is_done: isDone,
    created_at: nextTimestamp(),
  }));
  await demo.from("items").insert(items).throwOnError();
}

console.log(`Demonstration account ready with ${sampleLists.length} lists.`);
