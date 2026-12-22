import { expect, type Page } from "@playwright/test";
import { localSupabase, mailUrl, newClient } from "../local-supabase";

const { url, secretKey } = localSupabase();
const admin = newClient(url, secretKey);

export const password = "correct-horse-battery";
export const newEmail = () => `e2e-${crypto.randomUUID()}@example.com`;

/** Creates a confirmed account directly, for tests that are not about registration. */
export async function createAccount() {
  const email = newEmail();
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  return email;
}

export async function submitCredentials(page: Page, email: string, secret = password) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(secret);
  await page.locator("form button[type=submit]").click();
}

export async function logIn(page: Page, email: string, secret = password) {
  await page.goto("/login");
  await submitCredentials(page, email, secret);
  await expect(page.getByRole("heading", { level: 1, name: "Log in" })).toBeHidden();
}

/** Returns the app path of the link in the newest email sent to an address. */
export async function emailedPath(email: string, type: "email" | "recovery") {
  let path = "";
  await expect(async () => {
    const query = encodeURIComponent(`to:${email}`);
    const search = await fetch(`${mailUrl}/api/v1/search?query=${query}`);
    const { messages } = await search.json();
    const message = await fetch(`${mailUrl}/api/v1/message/${messages[0].ID}`);
    const { HTML } = await message.json();
    const match = /href="https?:\/\/[^/]+(\/auth\/confirm[^"]+)"/.exec(HTML);
    path = match![1]!.replaceAll("&amp;", "&");
    expect(path).toContain(`type=${type}`);
  }).toPass({ timeout: 15_000 });
  return path;
}

export async function createList(page: Page, name: string) {
  await page.getByRole("button", { name: /^Create (a )?list$/ }).first().click();
  await page.getByLabel("List name").fill(name);
  await page.getByRole("dialog").getByRole("button", { name: "Create list" }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

export async function addTask(page: Page, text: string) {
  await page.getByLabel("New task").fill(text);
  await page.getByLabel("New task").press("Enter");
  await expect(page.getByRole("checkbox", { name: `Complete “${text}”` })).toBeVisible();
}
