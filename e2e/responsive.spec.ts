import { test, expect } from "@playwright/test";
import { ROUTES } from "./routes";

test("mobile menu opens and navigates", async ({ page }) => {
  await page.goto("/mission");
  const menu = page.getByRole("button", { name: "Menu" });
  await expect(menu).toBeVisible();
  await menu.click();
  await page.getByRole("link", { name: "Risk & FMEA" }).click();
  await expect(page).toHaveURL(/\/risk$/);
  await expect(page.locator("main h1")).toHaveText("Risk register and FMEA");
});

for (const route of ROUTES) {
  test(`no horizontal page overflow on mobile: ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator("main h1").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}
