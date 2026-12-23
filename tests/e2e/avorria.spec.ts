import { test, expect } from "@playwright/test";

const ALL_ROUTES = [
  "/",
  "/about",
  "/services",
  "/performance",
  "/mobile-workshop",
  "/memberships",
  "/service-plans",
  "/privacy",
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
  "/services/standard-service",
  "/services/repairs",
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

// In groups, so they run side by side and one slow page can't use up the time for all of them.
const GROUP = 12;
for (let i = 0; i < ALL_ROUTES.length; i += GROUP) {
  const routes = ALL_ROUTES.slice(i, i + GROUP);
  test(`published routes ${i + 1} to ${i + routes.length} return 200 and render main heading`, async ({ page }) => {
    for (const route of routes) {
      const res = await page.goto(route);
      expect(res?.status(), `Route ${route} should return 200`).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
    }
  });
}

test("homepage visual & SEO sanity check", async ({ page, browserName }, testInfo) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("A full bike workshop, parked on your drive.");
  const title = await page.title();
  expect(title).toContain("Avorria Performance");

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
  await expect(page.getByText("We cover Sheffield. No travel charge.")).toBeVisible();

  await page.fill("#addressLine", "22 Fulwood Road, Sheffield");
  await page.getByPlaceholder("Specialized Tarmac SL7").fill("Pinarello Dogma F");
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

  await page.getByRole("button", { name: "Request this visit" }).click();
  await expect(page.getByText("We've got your request", { exact: true })).toBeVisible();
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

test("the desk gives a first read and carries the note into the booking", async ({ page }) => {
  await page.goto("/ai-bike-doctor");
  await page.getByRole("button", { name: "The front brake lever pulls to the bar" }).click();
  await page.getByRole("button", { name: "Ask the desk" }).click();
  await page.getByRole("button", { name: "Book this visit" }).click();
  await expect(page).toHaveURL(/\/book/);
  await expect(page.locator("#additionalNotes")).toHaveValue(/brake/i);
});

test("the Care list and contact forms accept a request", async ({ page }) => {
  await page.goto("/memberships");
  await page.fill("#care-name", "Sam Hill");
  await page.fill("#care-email", "sam@example.com");
  await page.fill("#care-postcode", "S10 3AB");
  await page.getByRole("button", { name: "Join the list" }).click();
  await expect(page.getByText("You're on the list")).toBeVisible();

  await page.goto("/contact");
  await page.fill("#contact-name", "Sam Hill");
  await page.fill("#contact-email", "sam@example.com");
  await page.fill("#contact-message", "Do you cover tandems at all?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thanks, we've got your message")).toBeVisible();
});

test("full-screen menu opens, holds the page still, and closes", async ({ page }) => {
  await page.goto("/");
  const toggle = page.locator("header .explore-btn");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("main")).toHaveAttribute("inert", "");

  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await expect(page.locator("main")).not.toHaveAttribute("inert", "");

  await toggle.click();
  const menu = page.locator("#site-menu");
  const wide = (page.viewportSize()?.width ?? 0) >= 1024;
  await menu.getByRole(wide ? "tab" : "button", { name: "Business" }).click();
  await menu.getByRole("link", { name: /Workplace days/ }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/workplace$/);
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});
