import { expect, test } from "@playwright/test";
import { createAccount, emailedPath, logIn, password, submitCredentials } from "./helpers";

test("forms explain invalid input and incorrect credentials", async ({ page }) => {
  await page.goto("/signup");
  await submitCredentials(page, "not-an-email", "short");
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();

  await page.goto("/login");
  await submitCredentials(page, "", "");
  await expect(page.getByText("Enter your password.")).toBeVisible();

  await submitCredentials(page, await createAccount(), "wrong-password");
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
});

test("signed-in users skip the login page, in every tab", async ({ page, context }) => {
  await logIn(page, await createAccount());
  const secondTab = await context.newPage();
  await secondTab.goto("/login");
  await expect(secondTab).toHaveURL("/");
});

test("the session cookie is not readable by scripts", async ({ page, context }) => {
  await logIn(page, await createAccount());
  const session = (await context.cookies()).filter(({ name }) => name.startsWith("sb-"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every(({ httpOnly, secure }) => httpOnly && secure)).toBe(true);
});

test("an expired session returns the user to the login page", async ({ page, context }) => {
  await logIn(page, await createAccount());
  await context.clearCookies();
  await page.getByRole("button", { name: "Create a list" }).click();
  await page.getByLabel("List name").fill("Too late");
  await page.getByRole("dialog").getByRole("button", { name: "Create list" }).click();
  await expect(page).toHaveURL("/login");
});

test("knowing the password is not enough to change it", async ({ page }) => {
  await logIn(page, await createAccount());
  await page.goto("/update-password");
  await expect(page).toHaveURL("/");
  await expect(page.getByLabel("New password")).toHaveCount(0);
});

test("a forgotten password can be reset by email", async ({ page }) => {
  const email = await createAccount();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("reset link is on its way");

  const resetPath = await emailedPath(email, "recovery");
  await page.goto(resetPath);
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Create your first list" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");

  await submitCredentials(page, email, password);
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  await logIn(page, email, "a-brand-new-password");
  await expect(page.getByRole("heading", { name: "Create your first list" })).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");
  await page.goto(resetPath);
  await expect(page.getByText("That link is invalid or has expired.")).toBeVisible();
});
