import { expect, test } from "@playwright/test";
import { addTask, createAccount, createList, logIn } from "./helpers";

test("lists and tasks are usable on a small screen", async ({ page }) => {
  await logIn(page, await createAccount());
  await createList(page, "Groceries");
  await addTask(page, "A deliberately long task name ".repeat(6).trim());
  await addTask(page, "Milk");
  await page.getByRole("checkbox", { name: "Complete “Milk”" }).tap();
  await expect(page.getByText("1 open task")).toBeVisible();

  const openMenu = () => page.getByRole("button", { name: "Open menu" }).tap();
  await openMenu();
  await createList(page, "Errands");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await openMenu();
  await page.getByRole("link", { name: "Groceries 1 open" }).tap();
  await expect(page.getByRole("heading", { level: 1, name: "Groceries" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
