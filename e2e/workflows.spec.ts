import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const KEY = "breeze-lab:workspace:v2";

async function fresh(page: Page) {
  await page.goto("/mission");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator("main h1")).toHaveText("Mission control");
}

test.describe("workflows", () => {
  test.beforeEach(async ({ page }) => { await fresh(page); });

  test("mission control shows derived metrics with formulas", async ({ page }) => {
    await expect(page.getByText("(done + ½·active) ÷ tasks")).toBeVisible();
    await expect(page.getByText("passed gates ÷ gates")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recommended next actions" })).toBeVisible();
  });

  test("requirement edits persist after reload, with linked tests", async ({ page }) => {
    await page.goto("/requirements");
    await page.getByRole("button", { name: "Add requirement" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByRole("textbox", { name: "ID", exact: true }).fill("ASM-99");
    await dlg.getByRole("textbox", { name: "Requirement", exact: true }).fill("E2E persistence check");
    await dlg.getByLabel("Linked test IDs").fill("TP-01, TP-02, TP-01");
    await dlg.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("cell", { name: "ASM-99", exact: true })).toBeVisible();
    await expect(page.getByRole("row", { name: /ASM-99/ }).getByRole("cell", { name: "TP-01, TP-02", exact: true })).toBeVisible();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByRole("cell", { name: "ASM-99", exact: true })).toBeVisible();
  });

  test("required fields are validated in the dialog", async ({ page }) => {
    await page.goto("/risk");
    await page.getByRole("button", { name: "Add risk" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel("Severity (S)").fill("4.5");
    await dlg.getByRole("button", { name: "Save" }).click();
    await expect(dlg.getByText("Required.")).toBeVisible();
    await expect(dlg.getByText("Enter a whole number.")).toBeVisible();
    await dlg.getByLabel("Hazard").fill("E2E hazard");
    await dlg.getByLabel("Severity (S)").fill("5");
    await dlg.getByLabel("Occurrence (O)").fill("4");
    await dlg.getByLabel("Detection (D)").fill("3");
    await dlg.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("row", { name: /E2E hazard/ }).getByText("60")).toBeVisible();
  });

  test("invalid import is rejected without changing data", async ({ page }) => {
    await page.goto("/data");
    await page.getByLabel("Choose a workspace JSON file").setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from('{"schemaVersion":2,"meta":{}}') });
    await expect(page.getByText("This file cannot be imported. Nothing was changed.")).toBeVisible();
    await page.getByLabel("Choose a workspace JSON file").setInputFiles({ name: "notjson.json", mimeType: "application/json", buffer: Buffer.from("{not json") });
    await expect(page.getByText("This file cannot be imported. Nothing was changed.")).toBeVisible();
  });

  test("valid backup round-trips through export and import", async ({ page }) => {
    await page.goto("/data");
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download backup (JSON)" }).click();
    const file = await (await dl).path();
    const text = readFileSync(file!, "utf8");
    expect(JSON.parse(text).schemaVersion).toBe(2);
    await page.getByLabel("Choose a workspace JSON file").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText("backup.json is valid.")).toBeVisible();
    await page.getByRole("button", { name: "Replace workspace" }).click();
    await expect(page.getByText("Imported backup.json.")).toBeVisible();
  });

  test("public-safe export redacts official details", async ({ page }) => {
    await page.goto("/data");
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download public-safe copy (JSON)" }).click();
    const text = readFileSync((await (await dl).path())!, "utf8");
    expect(text).toContain("REDACTED");
  });

  test("corrupt storage loads a fresh workspace and keeps the damaged copy", async ({ page }) => {
    await page.evaluate((k) => localStorage.setItem(k, "{corrupt"), KEY);
    await page.reload();
    await expect(page.getByText("Saved data could not be read, so a fresh workspace was loaded.")).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("breeze-lab:workspace:corrupt"))).toBe("{corrupt");
  });

  test("v1 workspace is migrated on load", async ({ page }) => {
    const v1 = readFileSync("tests/fixtures/v1-workspace.json", "utf8");
    await page.evaluate((d) => { localStorage.clear(); localStorage.setItem("breeze-lab:workspace:v1", d); }, v1);
    await page.reload();
    await expect(page.getByText(/upgraded from/)).toBeVisible();
    await page.goto("/diary");
    await expect(page.getByRole("cell", { name: /My entry/ }).first()).toBeVisible();
  });

  test("control simulator: faults latch and emergency stop needs power off", async ({ page }) => {
    await page.goto("/control");
    const status = page.locator(".panel-display");
    await page.getByRole("button", { name: "Power on" }).click();
    await expect(status).toContainText("MANUAL");
    await page.getByRole("button", { name: "AUTO", exact: true }).click();
    await page.getByLabel("Skin sensor connected").uncheck();
    await page.getByRole("button", { name: "Step once" }).click();
    await expect(status).toContainText("FAULT");
    await page.getByRole("button", { name: "Acknowledge fault" }).click();
    await expect(page.getByRole("log")).toContainText("Acknowledge refused");
    await page.getByLabel("Skin sensor connected").check();
    await page.getByRole("button", { name: "Step once" }).click();
    await page.getByRole("button", { name: "Acknowledge fault" }).click();
    await expect(status).toContainText("MANUAL");
    await page.getByRole("button", { name: "EMERGENCY STOP" }).click();
    await expect(status).toContainText("EMERGENCY SHUTDOWN");
    await expect(page.getByRole("button", { name: "MANUAL", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "Power off" }).click();
    await expect(status).toContainText("OFF");
    await expect(page.getByText("SIMULATED").first()).toBeVisible();
  });

  test("digital twin labels results as simulated and offers a table view", async ({ page }) => {
    await page.goto("/twin");
    await expect(page.getByText("Every output on this page is simulated.")).toBeVisible();
    await expect(page.getByText("Battery empty at")).toBeVisible();
    await page.getByRole("button", { name: "Show table" }).first().click();
    await expect(page.getByRole("region", { name: /data$/ }).first()).toBeVisible();
  });

  test("kanban moves a task and the board shows blocked work", async ({ page }) => {
    await page.goto("/board");
    const forward = page.getByRole("button", { name: 'Move "Enter official targets from the brief (keep confidential copy off Git)" forward to Research' });
    await forward.click();
    const researchCol = page.locator("section.kanban-col", { has: page.locator("#col-research") });
    await expect(researchCol.locator(".kcard > div:first-child", { hasText: /^Enter official targets/ })).toBeVisible();
    await expect(page.getByText("Blocked").first()).toBeVisible();
  });

  test("gate cannot pass without evidence", async ({ page }) => {
    await page.goto("/board");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Edit G1 Brief intake" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel("Decision", { exact: true }).selectOption("passed");
    await dlg.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("row", { name: /G1 Brief intake/ }).getByText("Pending")).toBeVisible();
  });

  test("command palette finds records and navigates", async ({ page }) => {
    await page.keyboard.press("Control+k");
    const box = page.getByRole("combobox", { name: "Search pages and records" });
    await expect(box).toBeFocused();
    await box.fill("battery overheating");
    await expect(page.getByRole("option", { name: /R-01 Battery overheating/ })).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/risk$/);
  });

  test("diary search filters entries", async ({ page }) => {
    await page.goto("/diary");
    const before = await page.locator("tbody tr").count();
    await page.getByLabel("Search entries").fill("zzzz-no-match");
    await expect(page.getByText("No entries match these filters.")).toBeVisible();
    await page.getByLabel("Search entries").fill("");
    await expect(page.locator("tbody tr")).toHaveCount(before);
  });

  test("library part can be added to the BOM", async ({ page }) => {
    await page.goto("/library");
    await page.getByRole("button", { name: "Add part" }).click();
    const dlg = page.getByRole("dialog");
    await dlg.getByRole("textbox", { name: "Part", exact: true }).fill("E2E fan");
    await dlg.getByRole("button", { name: "Save" }).click();
    await page.getByRole("button", { name: "Add E2E fan to the bill of materials" }).click();
    await page.goto("/components");
    await expect(page.getByRole("cell", { name: "E2E fan", exact: true }).first()).toBeVisible();
  });

  test("electrical lab shows battery sizing and sensitivity", async ({ page }) => {
    await page.goto("/power");
    await page.getByRole("button", { name: "Load illustrative example" }).click();
    await expect(page.getByText("Illustrative example loaded.")).toBeVisible();
    await expect(page.getByText("Runtime vs battery capacity")).toBeVisible();
  });

  test("thermal lab computes with stepwise working", async ({ page }) => {
    await page.goto("/thermal");
    const sec = page.locator("section", { has: page.getByRole("heading", { name: /Cooling demand/ }) });
    await sec.getByLabel("Metabolic heat production (W)").fill("400");
    await sec.getByLabel("Convective coefficient h (W/(m²·K))").fill("10");
    await sec.getByLabel("Covered area (m²)").fill("1");
    await sec.getByLabel("Skin temperature (°C)").fill("35");
    await sec.getByLabel("Ambient temperature (°C)").fill("40");
    await expect(sec.getByText("Cooling demand (estimate)")).toBeVisible();
    await expect(sec.getByText("450", { exact: true })).toBeVisible();
  });

  test("theme toggle persists", async ({ page }) => {
    const toDark = page.getByRole("button", { name: "Switch to dark theme" });
    if (await toDark.isVisible()) await toDark.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("report renders all sections and prints without app chrome", async ({ page }) => {
    await page.goto("/report");
    for (const h of ["1. Executive summary", "4. Literature review", "7. Mathematical models (estimates)", "10. Safety analysis", "13. References"]) {
      await expect(page.getByRole("heading", { name: h })).toBeVisible();
    }
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".sidebar")).toBeHidden();
    await expect(page.locator(".toolbar")).toBeHidden();
    const pdf = await page.pdf({ format: "A4" }).catch(() => null);
    if (pdf) expect(pdf.byteLength).toBeGreaterThan(10_000);
  });

  test("3D studio renders WebGL or the 2D fallback", async ({ page }) => {
    await page.goto("/studio");
    await expect(page.getByText("Conceptual visualisation. Not CAD and not dimensionally validated.")).toBeVisible();
    await expect(page.locator(".studio canvas, svg[aria-label^='Front elevation']").first()).toBeVisible();
    await page.getByRole("button", { name: "Use 2D" }).click();
    await expect(page.locator(".drawing-grid svg[aria-label^='Front elevation']")).toBeVisible();
    await expect(page.locator(".drawing-grid svg[aria-label^='Rear elevation']")).toBeVisible();
  });
});
