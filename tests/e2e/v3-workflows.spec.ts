import { expect, test } from "@playwright/test";

test("landing enters the flagship advisor", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name:/Right Model/ })).toBeVisible();
  await page.getByRole("link", { name:"Open Model Intelligence" }).click();
  await expect(page.getByRole("heading", { name:"Model Intelligence" })).toBeVisible();
});

test("workload changes update task-specific explanations", async ({ page, isMobile }) => {
  test.skip(isMobile, "Desktop shared-scenario control; mobile extraction is covered by responsive workflow tests");
  await page.goto("/console/advisor");
  await expect(page.getByText(/chat suitability is/i)).toBeVisible();
  await page.getByLabel("Shared application scenario").selectOption("software");
  await expect(page.getByText(/coding suitability is/i)).toBeVisible();
  await expect(page.getByText("Software engineering assistant").first()).toBeVisible();
});

test("image requirement removes text-only recommendations", async ({ page }) => {
  await page.goto("/console/advisor");
  await page.getByLabel("Require image input").check();
  await page.getByText("Why not alternatives?").click();
  await expect(page.getByText(/Image input is unsupported/).first()).toBeVisible();
});

test("strict budget exposes a no-feasible state", async ({ page }) => {
  await page.goto("/console/advisor");
  await page.getByLabel("Objective").selectOption("strict-budget");
  await page.getByLabel("Budget (USD)").fill("0.001");
  await expect(page.getByRole("heading", { name:"Requirements conflict" })).toBeVisible();
  await expect(page.getByText("NO FEASIBLE RECOMMENDATION")).toBeVisible();
});

test("shared scenario propagates into architecture", async ({ page, isMobile }) => {
  test.skip(isMobile, "Desktop shared-scenario control");
  await page.goto("/console/advisor");
  await page.getByLabel("Shared application scenario").selectOption("batch");
  await page.getByRole("link", { name:"Architecture Studio" }).click();
  await expect(page.getByRole("heading", { name:"Large-scale batch AI processing" })).toBeVisible();
  await expect(page.getByText("Bounded batch queue")).toBeVisible();
});

test("architecture timeline advances with real event state", async ({ page }) => {
  await page.goto("/console/architecture");
  await expect(page.getByRole("heading", { name:"REQUEST RECEIVED" })).toBeVisible();
  await page.getByRole("button", { name:"Step forward" }).click();
  await expect(page.getByRole("heading", { name:"VALIDATION PASSED" })).toBeVisible();
});

test("application studio demonstrates deterministic substitution", async ({ page }) => {
  await page.goto("/console/applications");
  await page.getByRole("button", { name:/Run routed simulation/ }).click();
  await expect(page.getByRole("heading", { name:"Deterministic handler selected" })).toBeVisible();
  await expect(page.getByText(/An exact database lookup/).first()).toBeVisible();
});

test("failure injection produces one bounded retry and fallback", async ({ page }) => {
  await page.goto("/console/reliability");
  await page.getByLabel("Failure scenario").selectOption("provider");
  await expect(page.getByText("INFERENCE FAILED")).toBeVisible();
  await expect(page.getByText(/One bounded retry/)).toBeVisible();
});

test("mobile navigation and layout remain usable", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile-only assertion");
  await page.goto("/console/advisor");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true);
  await page.getByLabel("Open workspace navigation").click();
  await expect(page.getByRole("navigation")).toBeVisible();
  await page.getByRole("link", { name:"FinOps Studio" }).click();
  await expect(page.getByRole("heading", { name:"FinOps Studio" })).toBeVisible();
});

test("scenario export is available", async ({ page }) => {
  await page.goto("/console/advisor");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name:"Export JSON" }).click();
  await expect((await download).suggestedFilename()).toMatch(/bedrockops-.*-scenario\.json/);
});
