import { expect, test, type Page } from "@playwright/test";

/** One visit from picking a real time to paying for it, with nobody home and part of the bill on a gift card. */
test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 1440, "One full run is enough");

const run = Date.now().toString(36);
let office: Page, customer: Page;
let reference = "", visit = "", code = "", date = "", time = "";

async function shot(page: Page, name: string) {
  const settled = () => page.waitForFunction(() => [...document.images].every((i) => i.complete || i.loading === "lazy"), undefined, { timeout: 8000 });
  await settled();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await settled();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-m.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `${name} fits a phone`).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 1440, height: 900 });
}

test.beforeAll(async ({ browser }) => {
  const open = async (ip: string) => (await browser.newContext({ baseURL: "http://127.0.0.1:3000", viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { "x-forwarded-for": ip } })).newPage();
  [office, customer] = await Promise.all([open("203.0.113.71"), open("203.0.113.72")]);
  await office.goto("/login?as=admin");
  await office.fill("#email", "manager@demo.test");
  await office.fill("#password", "AvorriaDemo2026!");
  await office.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(office.getByRole("heading", { name: /^Hello, / })).toBeVisible();
});

test("a gift card is bought, and only then has a code", async () => {
  await customer.goto("/gift-cards");
  await shot(customer, "gift-buy");
  await customer.getByRole("radio", { name: "Another amount" }).check();
  await customer.fill("#own", "30");
  await customer.fill("#to", "Sam");
  await customer.fill("#from", "Alex");
  await customer.fill("#message", "Happy birthday. Get those brakes looked at.");
  await customer.fill("#name", `Alex ${run}`);
  await customer.fill("#email", `gift-${run}@example.test`);
  await customer.getByRole("checkbox", { name: /gift card terms/ }).check();
  await customer.getByRole("button", { name: "Pay by card" }).click();
  await expect(customer).toHaveURL(/\/gift\/[\w-]{32}$/);
  await expect(customer.getByRole("heading", { name: "Sam, the bike workshop's coming to you" })).toBeVisible();
  code = (await customer.getByText(/^AV-\w{4}-\w{4}-\w{4}$/).textContent())!;
  expect(await customer.content()).not.toContain(`gift-${run}@example.test`);
  await shot(customer, "gift-card");
});

test("a real time is booked, and nobody else can have it", async ({ request }) => {
  await customer.goto("/book");
  await customer.fill("#postcode", "S10 3AB");
  await customer.fill("#addressLine", "22 Test Road, Sheffield");
  await customer.getByPlaceholder("Specialized Tarmac SL7").fill("Canyon Endurace");
  // A day of its own, so repeated runs don't fill each other's diary.
  const d = new Date(Date.UTC(2027, 3, 1 + (Number.parseInt(run.slice(-3), 36) % 150), 12));
  if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1);
  date = d.toISOString().slice(0, 10);
  await customer.fill("#preferredDate", date);
  const times = customer.getByRole("group", { name: "Arrival time" }).getByRole("radio");
  await times.first().check();
  time = (await times.first().getAttribute("value"))!;
  await customer.getByRole("radio", { name: /shed/i }).check();
  await customer.getByLabel("Where will we find it?").fill("Green shed, left of the house");
  await customer.fill("#customerName", `Robin ${run}`);
  await customer.fill("#customerEmail", `robin-${run}@example.test`);
  await customer.fill("#customerPhone", "07700900456");
  for (const box of await customer.locator('form input[type="checkbox"][required], input[type="checkbox"]').all()) if (!(await box.isChecked())) await box.check();
  await shot(customer, "book-times");
  const [res] = await Promise.all([customer.waitForResponse((r) => r.url().endsWith("/api/bookings")), customer.getByRole("button", { name: "Request this visit" }).click()]);
  ({ reference, visitPath: visit } = await res.json());
  expect(reference).toMatch(/^AV-/);
  await expect(customer.getByText("We've got your request", { exact: true })).toBeVisible();
  const left = await (await request.get(`/api/slots?minutes=60&date=${date}`)).json();
  expect(left.times).not.toContain(time);
  expect(JSON.stringify(left)).not.toContain(reference);
});

test("a private page still works if the form is sent before it has finished loading", async ({ browser }) => {
  const slow = await browser.newContext({ baseURL: "http://127.0.0.1:3000", javaScriptEnabled: false });
  const page = await slow.newPage();
  await page.goto(visit);
  await page.locator("form").filter({ has: page.getByLabel("Where will we find it?") }).getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved. We'll find it there, and send you photos.")).toBeVisible();
  await slow.close();
});

test("the customer moves the bike, and the office sees where", async () => {
  await customer.goto(visit);
  await expect(customer.getByText("Green shed, left of the house").first()).toBeVisible();
  await expect(customer.getByRole("button", { name: /^Pay £/ })).toHaveCount(0);
  await customer.getByLabel("Where will we find it?").fill("Blue garage at the back");
  await shot(customer, "visit-open");
  await customer.locator("form").filter({ has: customer.getByLabel("Where will we find it?") }).getByRole("button", { name: "Save" }).click();
  await expect(customer.getByText("Saved. We'll find it there, and send you photos.")).toBeVisible();
  await office.goto(`/admin/jobs/${reference}`);
  await expect(office.getByText("Blue garage at the back").first()).toBeVisible();
  await expect(office.locator("#time")).toHaveValue(time);
  await office.getByRole("button", { name: "Confirm and tell the customer" }).click();
  await expect(office.getByRole("heading", { name: "Move the visit" })).toBeVisible();
});

test("the visit can't start or finish without its photos", async () => {
  const add = async (label: string) => {
    const before = await office.getByRole("img").count();
    await office.selectOption("#photo-label", label);
    await office.locator("input[type=file]").setInputFiles("public/images/ebike-check.jpg");
    await expect.poll(() => office.getByRole("img").count(), { timeout: 15_000 }).toBeGreaterThan(before);
  };
  await office.getByRole("button", { name: "Start work" }).click();
  await expect(office.getByText(/add an Arrival photo/)).toBeVisible();
  await add("Arrival");
  await office.getByRole("button", { name: "Start work" }).click();
  const finish = office.getByRole("button", { name: "Finish and tell the customer" });
  await expect(finish).toBeVisible();
  await office.fill("#work-0", "Cleaned, checked and adjusted.");
  await office.getByRole("button", { name: "Save this bike" }).click();
  await expect(office.getByText("Saved.", { exact: true })).toBeVisible();
  await finish.click();
  await expect(office.getByText(/Add a Returned photo/)).toBeVisible();
  await add("Returned");
  await finish.click();
  await expect(finish).toHaveCount(0);
  await expect(office.getByText(/to pay\. The customer can pay/)).toBeVisible();
  await shot(office, "job-owed");
});

test("the gift card comes off, and the rest is paid by card", async () => {
  await customer.goto(visit);
  await shot(customer, "visit-owed");
  await customer.fill("#gift-code", "AV-2222-2222-2222");
  await customer.getByRole("button", { name: "Use it" }).click();
  await expect(customer.getByText("We can't find a gift card with that code.", { exact: false })).toBeVisible();
  await customer.fill("#gift-code", code.toLowerCase());
  await customer.getByRole("button", { name: "Use it" }).click();
  await expect(customer.getByText("Left to pay", { exact: true })).toBeVisible();
  await expect(customer.getByText("−£30")).toBeVisible();
  await customer.getByRole("button", { name: /^Pay £.* by card$/ }).click();
  await expect(customer.getByText("Thank you, that's paid.", { exact: false })).toBeVisible();
  await expect(customer.getByText(/^Paid £30 by gift card and £.* by card online\.$/)).toBeVisible();
  await expect(customer.getByRole("button", { name: /^Pay £/ })).toHaveCount(0);
  await shot(customer, "visit-paid");
  await office.reload();
  await expect(office.getByText(/Paid £30 by gift card and/)).toBeVisible();
});

test("the office can see, make and stop gift cards", async () => {
  await office.goto("/admin/gifts");
  const row = office.getByRole("listitem").filter({ hasText: `Alex ${run}` });
  await expect(row).toContainText("Used up");
  await office.fill("#price", "50");
  await office.fill("#name", `Prize ${run}`);
  await office.fill("#email", `prize-${run}@example.test`);
  await office.getByRole("button", { name: "Make the card" }).click();
  const made = office.getByRole("listitem").filter({ hasText: `Prize ${run}` });
  await expect(made).toContainText("Ready to use");
  await shot(office, "admin-gifts");
  office.once("dialog", (d) => d.accept());
  await made.getByRole("button", { name: "Stop it" }).click();
  await expect(made).toContainText("Stopped");
  await office.goto("/admin/reports");
  await expect(office.getByText("Paid by card online")).toBeVisible();
  await shot(office, "admin-reports");
});

test("a late cancellation can be paid online, or let off", async ({ request }) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + (d.getUTCDay() === 6 ? 2 : 1));
  const res = await request.post("/api/bookings", { headers: { "x-forwarded-for": "203.0.113.73" }, data: { postcode: "S10 3AB", serviceLocation: "home", addressLine: "1 Test Lane", bikes: [{ bicycleType: "road", makeAndModel: "Trek Domane", serviceSlug: "essential-service", extraIds: [] }], preferredDate: d.toISOString().slice(0, 10), preferredWindow: "morning", customerName: `Late ${run}`, customerEmail: `late-${run}@example.test`, customerPhone: "07700900456", acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true } });
  const late = await res.json();
  await office.goto(`/admin/jobs/${late.reference}`);
  office.once("dialog", (x) => x.accept());
  await office.getByLabel(/Charge the £20.* late fee/).check();
  await office.getByRole("button", { name: "Cancel visit" }).click();
  await expect(office.getByRole("button", { name: "Take the late fee off" })).toBeVisible();
  await customer.goto(late.visitPath);
  await expect(customer.locator("#gift-code")).toHaveCount(0);
  await shot(customer, "visit-late");
  await customer.getByRole("button", { name: /^Pay £20.* by card$/ }).click();
  await expect(customer.getByText("Thank you, that's paid.", { exact: false })).toBeVisible();
});
