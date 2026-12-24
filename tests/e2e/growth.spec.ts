import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";

/** Street Days, fleet tags and one-tap offers, each followed from one person's screen to the next. */
test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 1440, "One full run is enough");

const run = Date.now().toString(36);
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
const plus = (days: number) => {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
// A part of the postcode of its own on each run, so earlier runs never count as neighbours.
const sector = `${Number.parseInt(run.slice(-3), 36) % 10}`;
const area = ["S2", "S3", "S5", "S6", "S7", "S8", "S9", "S11", "S12", "S13", "S14", "S17"][Number.parseInt(run.slice(-5, -3), 36) % 12];
const near = (end: string) => `${area} ${sector}${end}`;
const fleetEmail = `fleet-${run}@example.test`;
const hostEmail = `host-${run}@example.test`;
let office: Page, rider: Page, manager: Page, engineer: Page;
let host = { reference: "", visitPath: "" };
let street = "";
let scanUrl = "";
let fleetRef = "";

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

/** Each customer books from their own connection, as they would in life. The site limits bookings from any one. */
let visitor = 0;
const book = (request: APIRequestContext, over: object) => request.post("/api/bookings", { data: order(over), headers: { "x-forwarded-for": `198.51.100.${++visitor}` } });

const newPage = async (browser: Browser) => (await browser.newContext({ baseURL: "http://127.0.0.1:3000", viewport: { width: 1440, height: 900 } })).newPage();
const order = (over: object) => ({
  postcode: near("AB"), serviceLocation: "home", addressLine: "4 Secret Lane", bikes: [{ bicycleType: "road", makeAndModel: "Trek Domane", serviceSlug: "essential-service", extraIds: [] }],
  preferredDate: plus(9), preferredWindow: "morning", customerName: `Hattie ${run}`, customerEmail: hostEmail, customerPhone: "07700 900123", acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true, noReminders: false, ...over,
});

async function signIn(page: Page, who: string, email: string) {
  await page.goto(`/login?as=${who}`);
  await page.fill("#email", email);
  await page.fill("#password", "AvorriaDemo2026!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Hello, / })).toBeVisible();
}

async function confirm(reference: string, date: string, time: string, person?: string) {
  await office.goto(`/admin/jobs/${reference}`);
  await office.fill("#date", date);
  await office.fill("#time", time);
  if (person) await office.selectOption("#assignedTo", { label: person });
  await office.getByRole("button", { name: "Confirm and tell the customer" }).click();
  await expect(office.getByRole("heading", { name: "Move the visit" })).toBeVisible();
}

test.beforeAll(async ({ browser }) => {
  [office, rider, manager, engineer] = await Promise.all([newPage(browser), newPage(browser), newPage(browser), newPage(browser)]);
  await signIn(office, "admin", "manager@demo.test");
});

test("Street Days: a neighbour joins from the shared link, and both call-outs come off", async ({ request }) => {
  expect((await (await request.get(`/api/street?postcode=${near("AB")}`)).json()).days).toEqual([]);
  host = await (await book(request, {})).json();
  // Nobody can claim the nearby price before there's a confirmed visit.
  expect((await book(request, { customerEmail: `n0-${run}@example.test`, nearbyPrice: true })).status()).toBe(409);
  await confirm(host.reference, plus(9), "09:00");

  await rider.goto(host.visitPath);
  await expect(rider.getByText("£71", { exact: false }).first()).toBeVisible();
  await expect(rider.getByRole("heading", { name: "Know someone nearby with a bike?" })).toBeVisible();
  await shot(rider, "street-visit");
  const card = (await rider.getByRole("link", { name: "Print a card" }).getAttribute("href"))!;
  street = card.replace(/\/card$/, "");

  const guest = await rider.context().browser()!.newPage({ baseURL: "http://127.0.0.1:3000", viewport: { width: 1440, height: 900 } });
  await guest.goto(street);
  const html = await guest.content();
  for (const secret of ["Secret Lane", "Hattie", hostEmail, near("AB"), host.reference]) expect(html, `never shows ${secret}`).not.toContain(secret);
  await shot(guest, "street-join");
  await guest.goto(card);
  await shot(guest, "street-card");
  await guest.goto(street);
  await guest.fill("#street-postcode", near("QT"));
  await guest.getByRole("button", { name: "See your price" }).click();
  await expect(guest.locator("#preferredDate")).toHaveValue(plus(9));
  await expect(guest.getByText("We're already near you")).toBeVisible();
  await expect(guest.getByText("No call-out or travel, because we're already nearby that day.")).toBeVisible();
  await shot(guest, "street-book");
  await guest.close();

  const joined = await (await book(request, { postcode: near("QT"), customerEmail: `n1-${run}@example.test`, nearbyPrice: true })).json();
  expect(joined.joined).toBe(true);
  // The host can't join their own day to dodge the charge.
  expect((await book(request, { nearbyPrice: true })).status()).toBe(409);
  await confirm(joined.reference, plus(9), "11:00");
  await rider.goto(host.visitPath);
  await expect(rider.getByText("Call-out", { exact: true })).toHaveCount(0);
});

test("fleet tags: the manager makes tags, and a rider reports a fault with a photo", async () => {
  await manager.goto("/login?as=client");
  await manager.getByRole("button", { name: /New here/ }).click();
  await manager.fill("#email", fleetEmail);
  await manager.getByRole("button", { name: "Send me a link" }).click();
  await manager.getByRole("link", { name: "Open the link" }).click();
  await manager.fill("#name", `Morgan ${run}`);
  await manager.fill("#password", "AvorriaDemo2026!");
  await manager.getByRole("button", { name: "Save and sign in" }).click();
  await expect(manager.getByRole("heading", { name: "Hello, Morgan" })).toBeVisible({ timeout: 20_000 });
  await manager.goto("/account/bikes");
  await manager.fill("#names", "Brompton C Line, Pool 1\nBrompton C Line, Pool 2\nBrompton C Line, Pool 3\nTern HSD, Cargo 1");
  await manager.selectOption("#new-type", "hybrid-commuter");
  await manager.getByRole("button", { name: "Add", exact: true }).click();
  // Four identical-looking bikes stay four bikes.
  await expect(manager.getByText("Hybrid or commuter, Pool")).toHaveCount(3);
  await manager.getByRole("navigation").getByRole("link", { name: "Fleet" }).click();
  await manager.getByRole("link", { name: "Print tags" }).click();
  await manager.getByRole("button", { name: "Make their tags" }).click();
  await expect(manager.getByText("Something wrong? Scan me")).toHaveCount(4);
  await shot(manager, "fleet-tags");
  await manager.goto("/account/fleet");
  await manager.getByRole("link", { name: "Pool 2" }).click();
  await expect(manager.getByRole("link", { name: "Report a fault" })).toBeVisible();
  scanUrl = (await manager.getByRole("link", { name: "Report a fault" }).getAttribute("href"))!;

  await rider.goto(scanUrl);
  await expect(rider.getByRole("heading", { name: "Pool 2" })).toBeVisible();
  expect(await rider.content()).not.toContain("Morgan");
  await rider.getByLabel("Brakes").check();
  await rider.getByLabel("No, don't ride it").check();
  await rider.fill("#text", `Front lever pulls to the bar ${run}`);
  await rider.fill("#reporter", "Sam");
  await rider.locator("input[type=file]").setInputFiles("public/images/ebike-check.jpg");
  await expect(rider.getByText("Photo added")).toBeVisible();
  await shot(rider, "scan-form");
  await rider.getByRole("button", { name: "Send report" }).click();
  await expect(rider.getByText("Please don't ride it")).toBeVisible();
  await rider.reload();
  await expect(rider.getByText("Don't ride this bike")).toBeVisible();
  expect(await rider.content(), "typed text stays private").not.toContain("Front lever pulls");
  await shot(rider, "scan-off");

  await manager.goto("/account/fleet?show=off");
  await expect(manager.getByText(`Front lever pulls to the bar ${run}`)).toBeVisible();
  const image = manager.locator('img[src^="/api/photos/"]');
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(100);
  expect((await rider.request.get((await image.getAttribute("src"))!)).status(), "photo is private").toBe(404);
  await manager.goto("/account/fleet");
  await shot(manager, "fleet-home");
});

test("fleet tags: one visit, and the engineer has to answer each fault before finishing", async () => {
  await manager.goto("/account/fleet/book");
  await expect(manager.getByLabel("Pool 2").first()).toBeChecked();
  await manager.getByRole("checkbox", { name: /Pool 3/ }).check();
  await manager.fill("#date", plus(15));
  await manager.fill("#address", "The depot, bay 3");
  await manager.fill("#postcode", "DN1 2AB");
  await manager.selectOption("#place", "workplace");
  await manager.fill("#phone", "07700 900456");
  await manager.fill("#po", "PO-4471");
  await shot(manager, "fleet-book");
  await manager.getByLabel(/I agree to the/).check();
  await manager.getByRole("button", { name: "Send booking request" }).click();
  await expect(manager).toHaveURL(/\/visit\/AV-/);
  await expect(manager.getByRole("heading", { name: "Brompton C Line (Pool 2)" })).toBeVisible();
  fleetRef = manager.url().match(/AV-[0-9A-F]+/)![0];

  // A second bike's fault can be added to that visit.
  await manager.goto("/account/fleet");
  await manager.getByRole("link", { name: "Cargo 1" }).click();
  await rider.goto((await manager.getByRole("link", { name: "Report a fault" }).getAttribute("href"))!);
  await rider.getByLabel("Lights").check();
  await rider.getByLabel("Yes, it's safe to ride").check();
  await rider.getByRole("button", { name: "Send report" }).click();
  await expect(rider.getByText("Thanks, that's reported")).toBeVisible();
  await manager.goto("/account/fleet");
  manager.once("dialog", (d) => d.accept());
  await manager.getByRole("button", { name: /Add to the visit on/ }).click();
  await expect(manager.getByRole("button", { name: /Add to the visit on/ })).toHaveCount(0);

  await confirm(fleetRef, today, "09:30", "Demo Technician");
  await signIn(engineer, "engineer", "technician@demo.test");
  await engineer.goto(`/engineer/jobs/${fleetRef}`);
  await expect(engineer.getByText(`Front lever pulls to the bar ${run}`)).toBeVisible();
  await engineer.getByRole("button", { name: "Start work" }).click();
  await expect(engineer.getByRole("button", { name: "Finish and tell the customer" })).toBeVisible();
  for (const i of [0, 1, 2]) {
    await engineer.fill(`#work-${i}`, "Checked and adjusted.");
    if (i === 0) {
      await engineer.fill("#due-0", "Chain and pads");
      await engineer.fill("#dueDate-0", plus(10));
      await engineer.selectOption("#dueService-0", "essential-service");
    }
    await engineer.getByRole("button", { name: "Save this bike" }).nth(i).click();
    await expect(engineer.getByText("Saved.", { exact: true })).toHaveCount(i + 1);
  }
  await engineer.getByRole("button", { name: "Finish and tell the customer" }).click();
  await expect(engineer.getByText(/Say whether the reported fault on/)).toBeVisible();
  const box = engineer.getByRole("region").or(engineer.locator("section")).filter({ has: engineer.getByRole("heading", { name: "Faults riders reported" }) }).last();
  await shot(engineer, "eng-faults");
  const brakes = box.getByRole("listitem").filter({ hasText: "Brakes" });
  await brakes.getByLabel("Note for the customer").fill("New cable fitted");
  await brakes.getByRole("button", { name: "Fixed", exact: true }).click();
  await expect(brakes.getByText("Fixed: New cable fitted")).toBeVisible();
  const lights = box.getByRole("listitem").filter({ hasText: "Lights" });
  await lights.getByLabel("Note for the customer").fill("Needs a new dynamo");
  await lights.getByRole("button", { name: "Not fixed" }).click();
  await expect(lights.getByText("Not fixed: Needs a new dynamo")).toBeVisible();
  await engineer.getByRole("button", { name: "Finish and tell the customer" }).click();
  await expect(engineer.getByRole("link", { name: "Open Passport" })).toHaveCount(3);

  await rider.goto(scanUrl);
  await expect(rider.getByText("Don't ride this bike")).toHaveCount(0);
  await manager.goto("/account/fleet?show=attention");
  await expect(manager.getByRole("heading", { name: "Cargo 1" })).toBeVisible();
  await manager.goto("/account/fleet");
  await manager.getByRole("link", { name: "Pool 2" }).click();
  await expect(manager.getByText(/Fixed on visit .*New cable fitted/)).toBeVisible();
  await shot(manager, "fleet-record");
  const csv = await (await manager.request.get("/account/export?type=fleet")).text();
  expect(csv).toContain("New cable fitted");
  await manager.goto(`/account/receipt/${fleetRef}`);
  await expect(manager.getByText("Your order PO-4471")).toBeVisible();
});

test("offers: the office sends one, and the customer books it in one tap", async ({ request }) => {
  // Someone else nearby gives the van a reason to be there.
  const other = await (await book(request, { postcode: "DN1 2ZZ", bikes: [{ bicycleType: "road", makeAndModel: "Trek Domane", serviceSlug: "complete-service", extraIds: [] }], preferredDate: plus(6), customerEmail: `n2-${run}@example.test` })).json();
  expect(other.reference).toMatch(/^AV-/);
  await confirm(other.reference, plus(6), "09:00");
  await office.goto("/admin/reminders");
  const row = office.getByRole("listitem").filter({ hasText: `Morgan ${run}` }).first();
  await expect(row).toContainText("Chain and pads");
  await shot(office, "offers-desk");
  // Its own time, so repeated runs don't collide.
  const slotDay = plus(12 + (Number.parseInt(run.slice(-2), 36) % 12));
  await row.getByLabel("Day").fill(slotDay);
  await row.getByLabel("Arrive at").fill("14:00");
  await row.getByRole("button", { name: "Send offer" }).click();
  await expect(office.getByRole("listitem").filter({ hasText: `Morgan ${run}` }).getByRole("link", { name: "See it" })).toBeVisible();
  const path = (await office.getByRole("listitem").filter({ hasText: `Morgan ${run}` }).getByRole("link", { name: "See it" }).getAttribute("href"))!;

  await manager.goto("/account");
  await expect(manager.getByRole("link", { name: "See the offer" })).toBeVisible();
  await shot(manager, "acc-offer");
  await rider.goto(path);
  await expect(rider.getByRole("link", { name: "booking terms", exact: true })).toBeVisible();
  await shot(rider, "offer-page");
  await rider.getByRole("button", { name: /^Yes, book it and pay £/ }).click();
  await expect(rider).toHaveURL(/\/visit\/AV-/);
  await expect(rider.getByRole("heading", { name: "Your visit is booked" })).toBeVisible();
  await expect(rider.getByText("arriving about 14:00")).toBeVisible();
  await rider.goto(path);
  await expect(rider.getByRole("heading", { name: "That's booked" })).toBeVisible();
  await rider.getByRole("button", { name: "Stop all service reminders" }).click();
  await expect(rider.getByText("Service reminders are off.")).toBeVisible();
  await manager.goto("/account/details");
  await expect(manager.getByRole("button", { name: "Turn them on" })).toBeVisible();
  await shot(manager, "acc-details");
  expect((await request.get("/api/cron/offers")).status()).toBe(401);
});

test("the new public pages read well at both sizes", async () => {
  for (const [path, name] of [["/street-days", "site-street"], ["/fleet-maintenance", "site-fleet"], ["/", "site-home"], ["/passport", "site-passport"]]) {
    await rider.goto(path);
    await shot(rider, name);
  }
  await office.goto("/admin/settings");
  await expect(office.getByRole("heading", { name: "Street Days and service offers" })).toBeVisible();
  await shot(office, "adm-settings");
});
