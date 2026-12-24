import { expect, test } from "@playwright/test";

// The app uses the shared hosted API, so these tests only read data.

test("home page shows the global feed", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "conduit" })).toBeVisible();
  await expect(page.getByText("Global Feed")).toHaveClass(/active/);
  await expect(
    page.locator("app-article-preview").first().getByRole("heading"),
  ).toBeVisible();
});

test("visitor can navigate to the sign in page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();

  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("sign in button is enabled only when the form is filled", async ({
  page,
}) => {
  await page.goto("/login");
  const signInButton = page.getByRole("button", { name: "Sign in" });

  await expect(signInButton).toBeDisabled();
  await page.getByPlaceholder("Email").fill("user@example.com");
  await expect(signInButton).toBeDisabled();
  await page.getByPlaceholder("Password").fill("password");
  await expect(signInButton).toBeEnabled();
});
