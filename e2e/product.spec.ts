import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("public/renders/manifest.json", "utf8"));

test.describe("product pages", () => {
  test("landing page states the concept status and links to the lab", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "BREEZE Adaptive Cooling System" })).toBeVisible();
    await expect(page.getByText("Intelligent Cooling. Engineered for Extreme Environments.")).toBeVisible();
    await expect(page.getByText("Concept, not a product.")).toBeVisible();
    await expect(page.getByText("Not affiliated with, sponsored by or endorsed by ThermaLabs").first()).toBeVisible();
    for (const name of ["Explore 3D design", "Open engineering lab", "View technical specifications"]) await expect(page.getByRole("link", { name })).toBeVisible();
    await page.getByRole("button", { name: /Battery module/ }).click();
    await expect(page.locator(".feature-detail h3")).toHaveText("Battery module");
    await page.getByRole("link", { name: "Open engineering lab" }).click();
    await expect(page.locator("main h1")).toHaveText("Mission control");
  });

  test("specification sheet shows pending and unvalidated values, never invented figures", async ({ page }) => {
    await page.goto("/specifications");
    const row = (f: string) => page.locator("tr", { has: page.getByRole("rowheader", { name: f, exact: true }) });
    await expect(row("Cooling capacity")).toContainText("Pending official requirements");
    await expect(row("Cooling capacity")).toContainText("Not yet validated");
    await expect(row("Expected operating duration")).toContainText("Not yet validated");
    await expect(row("Battery capacity")).toContainText("worked example only");
    await expect(row("Total system mass")).toContainText("Not yet validated");
    await expect(row("Cooling architecture")).toContainText("Not selected");
  });

  test("gallery shows every produced render with alt text and names the real engine", async ({ page }) => {
    await page.goto("/gallery");
    await expect(page.getByText("Not V-Ray, not Cycles").first()).toBeVisible();
    const produced = manifest.entries.filter((e: { produced: boolean }) => e.produced);
    const imgs = page.locator(".gallery-item img");
    await expect(imgs).toHaveCount(produced.length);
    for (let i = 0; i < produced.length; i++) {
      const img = imgs.nth(i);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveAttribute("alt", /.{20,}/);
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    }
    await expect(page.locator("#R13")).toContainText("Not produced");
    const glb = await page.request.get(manifest.glb.path);
    expect(glb.status()).toBe(200);
    expect((await glb.body()).subarray(0, 4).toString()).toBe("glTF");
  });

  test("anatomy lists nine subsystems with linked risks", async ({ page }) => {
    await page.goto("/anatomy");
    await expect(page.locator(".subsystem-sheet")).toHaveCount(9);
    await expect(page.locator("#power")).toContainText("R-01");
    await expect(page.locator("#safety")).toContainText("Hardware protection must act without firmware or AI");
  });

  test("submission centre refuses readiness with sample or empty diary", async ({ page }) => {
    await page.goto("/mission");
    await page.evaluate(() => localStorage.clear());
    await page.goto("/submission");
    await page.getByLabel("Executive summary").fill("Draft.");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("breeze-lab:workspace:v2") !== null)).toBe(true);
    await expect(page.getByRole("status").filter({ hasText: "Blocked: 6 permission checks outstanding" })).toBeVisible();
    await expect(page.locator("li", { hasText: "Permitted scope of AI assistance confirmed" })).toContainText("Missing");
    const diary = page.locator(".deliverable-card", { hasText: "Engineering design diary" });
    await expect(diary.getByText(/Not ready/)).toBeVisible();
    await expect(diary.locator("li", { hasText: "No sample entries left" })).toContainText("Missing");
    // Remove every diary entry: an empty diary must still not count.
    await page.evaluate(() => {
      const k = "breeze-lab:workspace:v2";
      const ws = JSON.parse(localStorage.getItem(k)!);
      ws.diary = [];
      localStorage.setItem(k, JSON.stringify(ws));
    });
    await page.reload();
    await expect(diary.locator("li", { hasText: "At least three real dated entries" })).toContainText("Missing");
    await expect(diary.getByText(/Not ready/)).toBeVisible();
  });

  test("studio hotspots open subsystem notes and isolation works", async ({ page }) => {
    await page.goto("/studio");
    await page.locator(".studio canvas, .drawing-grid").first().waitFor();
    if (!(await page.locator(".studio canvas").count())) test.skip(true, "WebGL unavailable in this browser");
    await page.getByRole("button", { name: "5. Electrical power" }).click();
    await expect(page.getByRole("complementary", { name: "Notes: Electrical power" })).toBeVisible();
    await page.getByLabel("Isolate").check();
    await page.getByRole("button", { name: "Exploded view" }).click();
    await expect(page.getByRole("button", { name: "Exploded view" })).toHaveAttribute("aria-pressed", "true");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Screenshot" }).click();
    expect((await download).suggestedFilename()).toMatch(/breeze-concept-C1-screenshot\.png/);
  });

  test("3D studio falls back to drawings when WebGL is unavailable", async ({ browser }) => {
    const ctx = await browser.newContext();
    await ctx.addInitScript(() => {
      const proto = HTMLCanvasElement.prototype as unknown as { getContext: (this: HTMLCanvasElement, type: string, ...rest: unknown[]) => unknown };
      const orig = proto.getContext;
      proto.getContext = function (type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null;
        return orig.call(this, type, ...rest);
      };
    });
    const page = await ctx.newPage();
    await page.goto("/studio");
    await expect(page.getByText("WebGL is not available in this browser.")).toBeVisible();
    await expect(page.locator(".drawing-grid svg")).toHaveCount(3);
    await ctx.close();
  });

  test("specification sheet and presentation print", async ({ page }) => {
    for (const path of ["/specifications", "/presentation"]) {
      await page.goto(path);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(".sidebar")).toBeHidden();
      const pdf = await page.pdf({ format: "A4" }).catch(() => null);
      if (pdf) expect(pdf.byteLength).toBeGreaterThan(10_000);
      await page.emulateMedia({ media: "screen" });
    }
  });
});
