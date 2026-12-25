import { expect, test, type Page } from "@playwright/test";

/** Extra work added while booking, from the form to the price, the visit page and the job sheet. */
test.describe.configure({ mode: "serial" });

const run = Date.now().toString(36);
let visit = "";

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};

test("stepping up keeps the add-ons, and nothing is picked for you", async ({ page }) => {
  await page.goto("/book?service=essential-service");
  await page.fill("#postcode", "S10 3AB");
  const form = page.locator("form").filter({ has: page.locator("#postcode") });
  await expect(form.locator("input[type=checkbox]:checked")).toHaveCount(0);
  const quote = page.getByRole("complementary");
  await expect(quote).toContainText("£71");
  await expect(page.getByText("Standard Service for £43 more")).toBeVisible();
  await page.getByRole("checkbox", { name: /Bike Fit & Set-up/ }).check();
  await expect(quote).toContainText("£200");
  await shot(page, `add-ons-service-${test.info().project.name}`);
  await page.getByRole("button", { name: "Switch to this" }).click();
  await expect(page.locator("#bike-1-service")).toHaveValue("standard-service");
  await expect(page.getByRole("checkbox", { name: /Bike Fit & Set-up/ })).toBeChecked();
  await expect(quote).toContainText("£258");
  await quote.getByRole("button", { name: "Remove Bike Fit & Set-up" }).click();
  await expect(quote).toContainText("£114");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("a new bike build is booked with a fit and suspension set-up", async ({ page }) => {
  test.skip(page.viewportSize()?.width !== 1440, "One full run is enough");
  await page.goto("/book?service=bike-assembly");
  await page.fill("#postcode", "S10 3AB");
  await page.fill("#addressLine", "1 Test Street");
  await page.fill("#bike-1-model", "Santa Cruz Hightower");
  await expect(page.getByRole("checkbox", { name: /Suspension set-up/ })).toHaveCount(0);
  await page.selectOption("#bike-1-type", "mountain");
  await page.getByRole("checkbox", { name: /Bike Fit & Set-up/ }).check();
  await page.getByRole("checkbox", { name: /Suspension set-up/ }).check();
  await page.getByRole("checkbox", { name: "Tell me when Care opens" }).check();
  await expect(page.getByRole("complementary")).toContainText("£259");
  // A real gap long enough for it all, so repeated runs never fill up one day.
  await page.getByRole("button", { name: /^\w{3} \d+ \w{3}, \d\d:\d\d$/ }).last().click();
  await page.fill("#customerName", `Add On ${run}`);
  await page.fill("#customerEmail", `addon-${run}@example.test`);
  await page.fill("#customerPhone", "07700900123");
  for (const box of await page.locator("form input[type=checkbox][required]").all()) await box.check();
  await shot(page, "add-ons-build");
  await page.getByRole("button", { name: "Request this visit" }).click();
  await expect(page.getByText("We've got your request").first()).toBeVisible();
  await expect(page.getByText("You're on the Care list too")).toBeVisible();
  await page.getByRole("link", { name: "See your visit" }).click();
  await expect(page.getByText("New Bike Build, Bike Fit & Set-up, Suspension set-up")).toBeVisible();
  await expect(page.getByText("£259").first()).toBeVisible();
  visit = new URL(page.url()).pathname.split("/").pop()!.split(".")[0];
});

test("the office sees the added work and its checklist", async ({ page }) => {
  test.skip(page.viewportSize()?.width !== 1440, "One full run is enough");
  await page.goto("/login?as=admin");
  await page.fill("#email", "owner@demo.test");
  await page.fill("#password", "AvorriaDemo2026!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Demo" })).toBeVisible();
  await page.goto(`/admin/jobs/${visit}`);
  await expect(page.getByText("New Bike Build, Bike Fit & Set-up, Suspension set-up").first()).toBeVisible();
  await page.goto("/admin/enquiries");
  await expect(page.getByText(`Add On ${run}`).first()).toBeVisible();
});
