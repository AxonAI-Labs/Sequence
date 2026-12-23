import { expect, test } from "@playwright/test";
import { toDateString } from "../../lib/tasks";
import { addTask, createAccount, createList, logIn } from "./helpers";

test("one account cannot open another account's list", async ({ page, browser }) => {
  await logIn(page, await createAccount());
  await createList(page, "Private plans");
  await addTask(page, "Confidential task");

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await logIn(otherPage, await createAccount());
  await otherPage.goto(page.url());
  await expect(otherPage.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(otherPage.getByText("Confidential task")).toHaveCount(0);
  await otherContext.close();
});

test("a failed change is rolled back and explained", async ({ page, context }) => {
  await logIn(page, await createAccount());
  await createList(page, "Offline");
  await addTask(page, "Stay open");

  await context.setOffline(true);
  const checkbox = page.getByRole("checkbox", { name: "Complete “Stay open”" });
  await checkbox.click();
  await expect(page.getByText("Could not reach the server.")).toBeVisible();
  await expect(checkbox).not.toBeChecked();

  await context.setOffline(false);
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(page.getByText("Could not reach the server.")).toBeHidden();
});

test("the chosen theme persists and System follows the device", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await logIn(page, await createAccount());
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();

  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await page.reload();
  const dark = await background();
  expect(dark).not.toBe(light);

  await page.getByRole("button", { name: "Change theme" }).click();
  await page.getByRole("menuitemradio", { name: "System" }).click();
  expect(await background()).toBe(light);
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await background()).toBe(dark);
});

test("the task form adds and edits a description and due date", async ({ page }) => {
  const daysFromNow = (days: number) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return toDateString(date);
  };
  const panel = page.getByRole("dialog");
  await logIn(page, await createAccount());
  await createList(page, "Deadlines");
  await addTask(page, "Title only");

  await test.step("add through the form, keeping what was already typed", async () => {
    await page.getByLabel("New task").fill("Later");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(panel.getByLabel("Title")).toHaveValue("Later");
    await panel.getByLabel("Title").fill(" ");
    await panel.getByLabel("Description").fill("Bring the signed copy");
    await panel.getByLabel("Due date").fill(daysFromNow(1));
    await panel.getByRole("button", { name: "Add task" }).click();
    await expect(panel.getByText("Enter a title.")).toBeVisible();
    await expect(panel.getByLabel("Description")).toHaveValue("Bring the signed copy");

    await panel.getByLabel("Title").fill("Later");
    await panel.getByRole("button", { name: "Add task" }).click();
    await expect(panel).toBeHidden();
    await expect(page.getByLabel("New task")).toHaveValue("");
    await expect(page.getByText("Bring the signed copy")).toBeVisible();
    await expect(page.getByRole("button", { name: "Due Tomorrow" })).toBeVisible();
  });

  await test.step("track what is due, soonest first", async () => {
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await panel.getByLabel("Title").fill("Late");
    await panel.getByLabel("Due date").fill(daysFromNow(-1));
    await panel.getByRole("button", { name: "Add task" }).click();
    await expect(page.getByRole("button", { name: /Due Overdue/ })).toBeVisible();

    await page.getByRole("button", { name: "Due", exact: true }).click();
    await expect(page.getByRole("checkbox")).toHaveCount(2);
    await expect(page.getByRole("checkbox").first()).toHaveAccessibleName("Complete “Late”");
    await page.getByRole("checkbox", { name: "Complete “Late”" }).click();
    await expect(page.getByRole("checkbox")).toHaveCount(1);
  });

  await test.step("edit every field, then remove the date", async () => {
    await page.getByRole("button", { name: "Edit details of “Later”" }).click();
    await panel.getByLabel("Title").fill("Sooner");
    await panel.getByLabel("Description").fill("Bring both copies");
    await panel.getByLabel("Due date").fill(daysFromNow(0));
    await panel.getByRole("button", { name: "Save" }).click();
    await expect(panel).toBeHidden();
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "Complete “Sooner”" })).toBeVisible();
    await expect(page.getByText("Bring both copies")).toBeVisible();

    await page.getByRole("button", { name: "Due Today" }).click();
    await panel.getByRole("button", { name: "Remove date" }).click();
    await panel.getByRole("button", { name: "Save" }).click();
    await expect(panel).toBeHidden();
    await expect(page.getByRole("button", { name: "Due Today" })).toBeHidden();
    await expect(page.getByText("Bring both copies")).toBeVisible();
  });
});

test("tasks can be shown as cards, and the choice is remembered", async ({ page }) => {
  await logIn(page, await createAccount());
  await createList(page, "Layout");
  await addTask(page, "First");
  await addTask(page, "Second");
  const top = async (text: string) =>
    (await page.getByRole("listitem").filter({ hasText: text }).boundingBox())!.y;
  expect(await top("Second")).toBeGreaterThan(await top("First"));

  await page.getByRole("button", { name: "Card view" }).click();
  expect(await top("Second")).toBe(await top("First"));
  await page.getByRole("checkbox", { name: "Complete “First”" }).click();
  await expect(page.locator("header p")).toHaveText("1 open task");

  await page.reload();
  await expect(page.getByRole("button", { name: "Card view" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await createList(page, "Another list");
  await expect(page.getByRole("button", { name: "Card view" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await page.getByRole("button", { name: "List view" }).click();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Layout" })).toBeVisible();
  expect(await top("Second")).toBeGreaterThan(await top("First"));
});

test("relative due dates move on at midnight while the page stays open", async ({ page }) => {
  await page.clock.install({ time: new Date(2030, 2, 1, 23, 58) });
  await logIn(page, await createAccount());
  await createList(page, "Overnight");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Title").fill("Water the plants");
  await page.getByLabel("Due date").fill("2030-03-02");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("button", { name: "Due Tomorrow" })).toBeVisible();

  await page.clock.fastForward("03:00");
  await expect(page.getByRole("button", { name: "Due Today" })).toBeVisible();
});
