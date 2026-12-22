import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { localSupabase, newClient } from "../local-supabase";

const { url, publishableKey, secretKey } = localSupabase();
const admin = newClient(url, secretKey);
const anonymous = newClient(url, publishableKey);
const rlsViolation = "42501";

type TestUser = Awaited<ReturnType<typeof createUser>>;
let userA: TestUser;
let userB: TestUser;

/** Creates a confirmed user with one list and one task, using that user's own ordinary client. */
async function createUser(name: string) {
  const email = `${name}-${crypto.randomUUID()}@example.com`;
  const password = crypto.randomUUID();
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;

  const client = newClient(url, publishableKey);
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;

  const list = await client.from("lists").insert({ name: `${name} list` }).select().single();
  if (list.error) throw list.error;
  const item = await client
    .from("items")
    .insert({ list_id: list.data.id, text: `${name} task` })
    .select()
    .single();
  if (item.error) throw item.error;

  return { id: created.data.user.id, client, list: list.data, item: item.data };
}

/** Checks, as User B, that nothing User A tried has changed B's data. */
async function expectUserBUnchanged() {
  const { data } = await userB.client.from("lists").select("*, items(*)");
  expect(data).toEqual([{ ...userB.list, items: [userB.item] }]);
}

beforeAll(async () => {
  [userA, userB] = await Promise.all([createUser("user-a"), createUser("user-b")]);
});

afterAll(async () => {
  await Promise.all(
    [userA, userB].filter(Boolean).map((user) => admin.auth.admin.deleteUser(user.id)),
  );
});

describe("own data", () => {
  it.each(["A", "B"])("User %s sees exactly their own lists and tasks", async (name) => {
    const user = name === "A" ? userA : userB;
    const lists = await user.client.from("lists").select("id");
    const items = await user.client.from("items").select("id");
    expect(lists.data).toEqual([{ id: user.list.id }]);
    expect(items.data).toEqual([{ id: user.item.id }]);
  });
});

describe("User A against User B's lists", () => {
  it("cannot read them", async () => {
    const { data } = await userA.client.from("lists").select().eq("id", userB.list.id);
    expect(data).toEqual([]);
  });

  it("cannot rename them", async () => {
    const { data } = await userA.client
      .from("lists")
      .update({ name: "Taken" })
      .eq("id", userB.list.id)
      .select();
    expect(data).toEqual([]);
    await expectUserBUnchanged();
  });

  it("cannot delete them", async () => {
    const { data } = await userA.client.from("lists").delete().eq("id", userB.list.id).select();
    expect(data).toEqual([]);
    await expectUserBUnchanged();
  });

  it("cannot create a list owned by User B", async () => {
    const { error } = await userA.client.from("lists").insert({ name: "Planted", user_id: userB.id });
    expect(error?.code).toBe(rlsViolation);
    await expectUserBUnchanged();
  });

  it("cannot transfer ownership of a list to User B", async () => {
    const { error } = await userA.client
      .from("lists")
      .update({ user_id: userB.id })
      .eq("id", userA.list.id);
    expect(error?.code).toBe(rlsViolation);
    await expectUserBUnchanged();
  });
});

describe("User A against User B's tasks", () => {
  it("cannot read them", async () => {
    const { data } = await userA.client.from("items").select().eq("id", userB.item.id);
    expect(data).toEqual([]);
  });

  it("cannot create a task in User B's list", async () => {
    const { error } = await userA.client
      .from("items")
      .insert({ list_id: userB.list.id, text: "Planted" });
    expect(error?.code).toBe(rlsViolation);
    await expectUserBUnchanged();
  });

  it("cannot modify them", async () => {
    const { data } = await userA.client
      .from("items")
      .update({ text: "Taken", is_done: true, due_on: "2026-01-01", description: "Taken" })
      .eq("id", userB.item.id)
      .select();
    expect(data).toEqual([]);
    await expectUserBUnchanged();
  });

  it("cannot delete them", async () => {
    const { data } = await userA.client.from("items").delete().eq("id", userB.item.id).select();
    expect(data).toEqual([]);
    await expectUserBUnchanged();
  });

  it("cannot move a task into User B's list", async () => {
    const { error } = await userA.client
      .from("items")
      .update({ list_id: userB.list.id })
      .eq("id", userA.item.id);
    expect(error?.code).toBe(rlsViolation);
    await expectUserBUnchanged();
  });
});

describe("unauthenticated requests", () => {
  it.each(["lists", "items"] as const)("cannot read or delete %s", async (table) => {
    const read = await anonymous.from(table).select();
    const removed = await anonymous.from(table).delete().not("id", "is", null);
    expect(read.error?.code).toBe(rlsViolation);
    expect(removed.error?.code).toBe(rlsViolation);
  });

  it("cannot create or update data", async () => {
    const results = await Promise.all([
      anonymous.from("lists").insert({ name: "Planted", user_id: userB.id }),
      anonymous.from("items").insert({ list_id: userB.list.id, text: "Planted" }),
      anonymous.from("lists").update({ name: "Taken" }).eq("id", userB.list.id),
      anonymous.from("items").update({ text: "Taken" }).eq("id", userB.item.id),
    ]);
    expect(results.map(({ error }) => error?.code)).toEqual(Array(4).fill(rlsViolation));
    await expectUserBUnchanged();
  });
});

describe("database constraints", () => {
  it("rejects blank names and task text", async () => {
    const checkViolation = "23514";
    const list = await userA.client.from("lists").insert({ name: " \n " });
    const item = await userA.client.from("items").insert({ list_id: userA.list.id, text: "  " });
    expect(list.error?.code).toBe(checkViolation);
    expect(item.error?.code).toBe(checkViolation);
  });

  it("updates updated_at when a row changes", async () => {
    const { data } = await userA.client
      .from("items")
      .update({ is_done: true })
      .eq("id", userA.item.id)
      .select()
      .single();
    expect(Date.parse(data!.updated_at)).toBeGreaterThan(Date.parse(userA.item.updated_at));
  });

  it("deletes a list's tasks with the list", async () => {
    const list = await userA.client.from("lists").insert({ name: "Temporary" }).select().single();
    const listId = list.data!.id;
    await userA.client.from("items").insert({ list_id: listId, text: "Temporary" }).throwOnError();
    await userA.client.from("lists").delete().eq("id", listId).throwOnError();
    // A secret-key count bypasses RLS, so an orphaned row would be visible here.
    const { count, error } = await admin
      .from("items")
      .select("*", { count: "exact", head: true })
      .eq("list_id", listId);
    expect(error).toBeNull();
    expect(count).toBe(0);
  });
});
