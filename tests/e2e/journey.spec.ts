import { expect, test } from "@playwright/test";
import { addTask, createList, emailedPath, logIn, newEmail, submitCredentials } from "./helpers";

test("a new user can manage lists and tasks from registration to deletion", async ({ page }) => {
  const email = newEmail();
  const sidebar = page.getByRole("navigation", { name: "My Lists" });
  const openCount = page.locator("header p");

  await test.step("register and confirm the email address", async () => {
    await page.goto("/signup");
    await submitCredentials(page, email);
    await expect(page.getByRole("status")).toContainText("confirmation link");

    await page.goto("/login");
    await submitCredentials(page, email);
    await expect(page.getByText("Confirm your email address first")).toBeVisible();

    await page.goto(await emailedPath(email, "email"));
    await expect(page.getByRole("heading", { name: "Create your first list" })).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/login");
  });

  await test.step("log in, create a list and rename it", async () => {
    await logIn(page, email);
    await createList(page, "Launch");
    await page.getByRole("button", { name: "List options" }).click();
    await page.getByRole("menuitem", { name: "Rename list" }).click();
    await page.getByLabel("List name").fill("Product launch");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Product launch" })).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Product launch 0 open" })).toBeVisible();
  });

  await test.step("add and edit tasks, rejecting blank text", async () => {
    await page.getByLabel("New task").fill("   ");
    await page.getByLabel("New task").press("Enter");
    await expect(page.getByText("Enter a title.")).toBeVisible();

    await addTask(page, "Write brief");
    await addTask(page, "Book venue");
    await expect(openCount).toHaveText("2 open tasks");
    await expect(sidebar.getByRole("link", { name: "Product launch 2 open" })).toBeVisible();

    await page.getByRole("button", { name: "Edit Write brief" }).click();
    await page.getByLabel("Task text").fill("Discarded");
    await page.getByLabel("Task text").press("Escape");
    await page.getByRole("button", { name: "Edit Write brief" }).click();
    await page.getByLabel("Task text").fill("Write the brief");
    await page.getByLabel("Task text").press("Enter");
    await expect(page.getByRole("button", { name: "Edit Write the brief" })).toBeFocused();
  });

  const brief = page.getByRole("checkbox", { name: "Complete “Write the brief”" });

  await test.step("complete and reopen a task, with accurate counts and filters", async () => {
    await brief.click();
    await expect(brief).toBeChecked();
    await expect(openCount).toHaveText("1 open task");
    await expect(sidebar.getByRole("link", { name: "Product launch 1 open" })).toBeVisible();

    await page.getByRole("button", { name: "Open", exact: true }).click();
    await expect(brief).toBeHidden();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await expect(brief).toBeVisible();
    await page.getByRole("button", { name: "All", exact: true }).click();

    await brief.click();
    await expect(brief).not.toBeChecked();
    await expect(sidebar.getByRole("link", { name: "Product launch 2 open" })).toBeVisible();
    await brief.click();
    await expect(sidebar.getByRole("link", { name: "Product launch 1 open" })).toBeVisible();
  });

  await test.step("data survives a refresh", async () => {
    await page.reload();
    await expect(brief).toBeChecked();
    await expect(openCount).toHaveText("1 open task");
  });

  await test.step("logging out protects the list; logging in restores it", async () => {
    const listUrl = page.url();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL("/login");
    await page.goto(listUrl);
    await expect(page).toHaveURL("/login");
    await page.goto("/");
    await expect(page).toHaveURL("/login");

    await logIn(page, email);
    await expect(page).toHaveURL(listUrl);
    await expect(brief).toBeChecked();
  });

  await test.step("clear completed, delete a task, then delete the list", async () => {
    await page.getByRole("button", { name: "Clear completed" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Clear completed" }).click();
    await expect(brief).toBeHidden();

    await page.getByRole("button", { name: "Delete “Book venue”" }).click();
    await expect(page.getByText("Nothing here yet")).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Product launch 0 open" })).toBeVisible();

    const openDeleteDialog = async () => {
      await page.getByRole("button", { name: "List options" }).click();
      await page.getByRole("menuitem", { name: "Delete list" }).click();
    };
    await openDeleteDialog();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Product launch" })).toBeVisible();
    await openDeleteDialog();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete list" }).click();
    await expect(page.getByRole("heading", { name: "Create your first list" })).toBeVisible();
    await page.reload();
    await expect(page.getByText("No lists yet.")).toBeVisible();
  });
});
