import { test, expect } from "@playwright/test";

const ALL_ROUTES = [
  "/",
  "/about",
  "/services",
  "/performance",
  "/mobile-workshop",
  "/memberships",
  "/service-plans",
  "/ai-bike-doctor",
  "/events",
  "/events/peak-suspension-setup-lab-january",
  "/login",
  "/passport/AV-BIKE-1001",
  "/forgot-password",
  "/business",
  "/fleet-maintenance",
  "/workplace",
  "/areas",
  "/contact",
  "/book",
  "/faq",
  "/terms",
  "/passport",
  "/services/essential-check",
  "/services/essential-service",
  "/services/complete-service",
  "/services/performance-overhaul",
  "/services/brake-bleeding",
  "/services/drivetrain",
  "/services/wheel-and-bearing",
  "/services/bike-assembly",
  "/performance/suspension",
  "/performance/bike-setup",
  "/performance/custom-builds",
  "/performance/e-bike",
  "/areas/sheffield",
  "/areas/rotherham",
  "/areas/doncaster",
  "/areas/barnsley",
  "/areas/chesterfield",
  "/areas/worksop",
  "/areas/nottingham",
  "/areas/derby",
];

test("all published routes return 200 and render main heading", async ({ page }) => {
  for (const route of ALL_ROUTES) {
    const res = await page.goto(route);
    expect(res?.status(), `Route ${route} should return 200`).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  }
});

test("homepage visual & SEO sanity check", async ({ page, browserName }, testInfo) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("PRECISION IN EVERY RIDE.");
  const title = await page.title();
  expect(title).toContain("AVORRIA");

  await page.screenshot({
    path: `tests/e2e/screenshots/home-${testInfo.project.name}.png`,
    fullPage: false,
  });
});

test("booking workflow validates postcode, calculates quote, and creates booking", async ({
  page,
}, testInfo) => {
  await page.goto("/book");
  await page.fill("#postcode", "S10 3AB");
  await expect(page.getByText("Sheffield (South Yorkshire) covered")).toBeVisible();

  await page.fill("#addressLine", "22 Fulwood Road, Sheffield");
  await page.getByPlaceholder("e.g. Specialized Tarmac SL7").fill("Pinarello Dogma F");
  await page.fill("#preferredDate", "2027-02-10");
  await page.fill("#customerName", "Jordan Reed");
  await page.fill("#customerEmail", "jordan@example.com");
  await page.fill("#customerPhone", "07700900456");

  const checkboxes = page.locator('input[type="checkbox"]');
  const count = await checkboxes.count();
  for (let i = 0; i < count; i++) {
    const cb = checkboxes.nth(i);
    if (!(await cb.isChecked())) {
      await cb.check();
    }
  }

  await page.screenshot({
    path: `tests/e2e/screenshots/book-${testInfo.project.name}.png`,
    fullPage: false,
  });

  await page.getByRole("button", { name: "Request Appointment" }).click();
  await expect(page.getByText("Appointment Request Logged")).toBeVisible();
  await expect(page.getByText(/Reference:\s*AV-/)).toBeVisible();
});

test("Directive 003 end-to-end: customer login, guided bike registration, passport QR & component inventory", async ({
  page,
}, testInfo) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Rider Account" }).click();
  await page.getByRole("button", { name: "Sign In", exact: true }).last().click();

  await expect(page).toHaveURL(/\/account/);
  await expect(page.getByText("Unified Customer Account")).toBeVisible();

  await page.getByRole("button", { name: "Register Bike" }).click();
  await page.getByPlaceholder("Manufacturer (e.g. Canyon) *").fill("Pinarello");
  await page.getByPlaceholder("Model (e.g. Aeroad CFR) *").fill("Dogma F");
  await page.getByPlaceholder("Frame Serial Number *").fill(`PIN-${Date.now()}`);
  await page.getByRole("button", { name: "Next Step →" }).click();
  await page.getByRole("button", { name: "Next Step →" }).click();
  await page.getByRole("button", { name: "Activate & Generate QR Bike Passport" }).click();

  await expect(page.getByText("Pinarello Dogma F").first()).toBeVisible();

  await page.goto("/passport/AV-BIKE-1001");
  await expect(page.getByText("AV-BIKE-1001").first()).toBeVisible();
  await expect(page.getByAltText("QR code for Bike Passport AV-BIKE-1001")).toBeVisible();

  await page.screenshot({
    path: `tests/e2e/screenshots/passport-${testInfo.project.name}.png`,
    fullPage: false,
  });
});
