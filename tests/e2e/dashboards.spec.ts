import { expect, test, type Browser, type Page } from "@playwright/test";

/** One client, one engineer and the office, working on the same visit from their own dashboards. */
test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 1440, "One full run is enough");

const run = Date.now().toString(36);
const email = `client-${run}@example.test`;
const password = "a very long password";
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
let client: Page, engineer: Page, office: Page;
let reference = "";
let visit = "";
let photo = "";

/** With SHOTS set, saves each screen at desktop and phone size. */
async function shot(page: Page, name: string) {
  if (!process.env.SHOTS) return;
  const settled = () => page.waitForFunction(() => [...document.images].every((i) => i.complete || i.loading === "lazy"), undefined, { timeout: 8000 });
  await settled();
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await settled();
  await page.screenshot({ path: `${process.env.SHOTS}/${name}-m.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `${name} fits a phone`).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 1440, height: 900 });
}

const newPage = async (browser: Browser) => (await browser.newContext({ baseURL: "http://127.0.0.1:3000", viewport: { width: 1440, height: 900 } })).newPage();

async function signIn(page: Page, area: string, who: string, pass: string) {
  await page.goto(`/login?as=${area}`);
  await page.fill("#email", who);
  await page.fill("#password", pass);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Hello, / })).toBeVisible();
}

test.beforeAll(async ({ browser }) => {
  [client, engineer, office] = await Promise.all([newPage(browser), newPage(browser), newPage(browser)]);
});

test("a booking made without an account shows up once the client proves the email is theirs", async ({ request }) => {
  const res = await request.post("/api/bookings", {
    data: {
      postcode: "S10 3AB", serviceLocation: "home", addressLine: "4 Test Lane, on the drive", bikes: [{ bicycleType: "road", makeAndModel: "Trek Domane", serviceSlug: "essential-service", extraIds: [] }],
      preferredDate: "2027-01-12", preferredWindow: "morning", customerName: `Casey ${run}`, customerEmail: email, customerPhone: "07700 900123",
      acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true,
    },
  });
  const body = await res.json();
  reference = body.reference;
  visit = body.visitPath;

  await client.goto("/account");
  await expect(client).toHaveURL(/\/login\?as=client/);
  await client.getByRole("button", { name: /New here/ }).click();
  await client.fill("#email", email);
  await client.getByRole("button", { name: "Send me a link" }).click();
  const link = client.getByRole("link", { name: "Open the link" });
  const href = (await link.getAttribute("href"))!;
  await link.click();
  await client.fill("#name", `Casey ${run}`);
  await client.fill("#password", password);
  await client.getByRole("button", { name: "Save and sign in" }).click();
  await expect(client.getByRole("heading", { name: "Hello, Casey" })).toBeVisible({ timeout: 20_000 });
  await expect(client.getByText("Waiting for us to confirm")).toBeVisible();

  await client.goto("/account/details");
  await expect(client.locator("#address")).toHaveValue("4 Test Lane, on the drive");
  await client.context().clearCookies();
  await client.goto(href);
  await client.reload();
  await client.fill("#name", "Someone Else").catch(() => {});
  await client.fill("#password", "another password");
  await client.getByRole("button", { name: "Save and sign in" }).click();
  await expect(client.getByText("expired or been used")).toBeVisible();
  await signIn(client, "client", email, password);
});

test("the client saves bikes and books with everything filled in", async () => {
  await client.goto("/account/bikes");
  await client.fill("#names", "Brompton C Line, Pool 1\nBrompton P Line, Pool 2");
  await client.selectOption("#new-type", "hybrid-commuter");
  await client.getByRole("button", { name: "Add", exact: true }).click();
  await expect(client.getByRole("heading", { name: "Brompton P Line" })).toBeVisible();
  const row = client.getByRole("listitem").filter({ has: client.getByRole("heading", { name: "Brompton C Line" }) });
  await row.getByRole("link", { name: "Book it in" }).click();
  await expect(client.locator("#bike-1-model")).toHaveValue("Brompton C Line");
  await expect(client.locator("#bike-1-type")).toHaveValue("hybrid-commuter");
  await expect(client.getByLabel("Email", { exact: false }).first()).toHaveValue(email);
});

test("the office adds stock, gives the visit to an engineer for today", async () => {
  await signIn(office, "admin", "manager@demo.test", "AvorriaDemo2026!");
  await office.goto("/admin/stock");
  await office.fill("#new-name", `Chain ${run}`);
  await office.fill("#new-price", "34.50");
  await office.fill("#new-quantity", "2");
  await office.getByRole("button", { name: "Add", exact: true }).click();
  await expect(office.getByText(`Chain ${run}`).first()).toBeVisible();
  await office.goto(`/admin/jobs/${reference}`);
  await office.fill("#date", today);
  await office.fill("#time", "09:15");
  await office.selectOption("#assignedTo", { label: "Demo Technician" });
  await office.getByRole("button", { name: "Confirm and tell the customer" }).click();
  await expect(office.getByRole("heading", { name: "Move the visit" })).toBeVisible();
});

test("the engineer checks the van, sets off, adds a photo and quotes from stock", async () => {
  await signIn(engineer, "engineer", "technician@demo.test", "AvorriaDemo2026!");
  await engineer.goto("/engineer/van");
  await engineer.fill("#van", "AV26 TST");
  await engineer.fill("#mileage", "1200");
  for (const box of await engineer.getByLabel("Fine").all()) await box.check();
  await engineer.getByLabel("Problem").nth(1).check();
  await engineer.fill("#note", `Nearside indicator out ${run}`);
  await engineer.getByRole("button", { name: "Save the check" }).click();
  await expect(engineer.getByText("The office can see the problem")).toBeVisible();
  await shot(engineer, "eng-van");

  await engineer.goto("/engineer");
  await expect(engineer.getByText(`Casey ${run}`).first()).toBeVisible();
  await shot(engineer, "eng-today");
  await engineer.goto(`/engineer/jobs/${reference}`);
  await engineer.getByRole("button", { name: "I'm on my way" }).click();
  await expect(engineer.getByText("You set off at")).toBeVisible();
  await client.goto("/account");
  await expect(client.getByText("We're on our way")).toBeVisible();
  await client.goto(visit);
  await expect(client.getByText("We should be with you about")).toBeVisible();

  await engineer.getByRole("button", { name: "Start work" }).click();
  await expect(engineer.getByRole("button", { name: "Finish and tell the customer" })).toBeVisible();
  await engineer.locator("input[type=file]").setInputFiles("public/images/ebike-check.jpg");
  const image = engineer.locator('img[src^="/api/photos/"]');
  await expect(image).toBeVisible();
  photo = (await image.getAttribute("src"))!;
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(100);

  await engineer.getByText("Quote something from the van").click();
  await engineer.selectOption("#stock-part", { label: `Chain ${run}, £34.50 (2 left)` });
  await engineer.fill("#stock-reason", "0.75% stretched");
  await engineer.getByRole("button", { name: "Ask the customer" }).last().click();
  await expect(engineer.getByText("Waiting for an answer")).toBeVisible();
  await shot(engineer, "eng-job");
});

test("the client approves the part from their dashboard, and the stock comes off when it's done", async () => {
  await client.goto("/account");
  await expect(client.getByText("0.75% stretched")).toBeVisible();
  await shot(client, "acc-home");
  await client.getByRole("button", { name: "Yes, fit it" }).click();
  await expect(client.getByRole("button", { name: "Yes, fit it" })).toHaveCount(0);

  await engineer.reload();
  await engineer.fill("#work-0", "Full service, new chain fitted.");
  await engineer.fill("#due-0", "Brake pads in about 500 miles");
  await engineer.getByRole("button", { name: "Save this bike" }).click();
  await expect(engineer.getByText("Saved.", { exact: true })).toBeVisible();
  await engineer.getByRole("button", { name: "Finish and tell the customer" }).click();
  await expect(engineer.getByRole("link", { name: "Open Passport" })).toBeVisible();
  await engineer.goto("/engineer/stock");
  await expect(engineer.getByRole("listitem").filter({ hasText: `Chain ${run}` })).toContainText("1");
  await shot(engineer, "eng-stock");

  await client.goto("/account/payments");
  await expect(client.getByText("To pay", { exact: true })).toBeVisible();
  await client.getByRole("link", { name: new RegExp(reference) }).click();
  await expect(client.getByText(`Chain ${run}, fitted`)).toBeVisible();
  await shot(client, "acc-receipt");
  for (const page of ["visits", "bikes", "payments", "details"]) {
    await client.goto(`/account/${page}`);
    await shot(client, `acc-${page}`);
  }
  const history = await client.request.get("/account/export?type=history");
  expect(await history.text()).toContain("Full service, new chain fitted.");
});

test("messages go both ways", async () => {
  await client.goto("/account/messages");
  await client.fill("#text", `Can you look at our pool bikes? ${run}`);
  await client.getByRole("button", { name: "Send", exact: true }).click();
  await expect(client.getByRole("list", { name: "Messages" })).toContainText(run);
  await office.goto("/admin/messages");
  await office.getByRole("link", { name: new RegExp(`Casey ${run}`) }).click();
  await office.fill("#text", "Yes, we'd be glad to.");
  await office.getByRole("button", { name: "Send", exact: true }).click();
  await expect(office.getByRole("list", { name: "Messages" })).toContainText("glad to");
  await expect(office.getByRole("navigation", { name: "Admin" }).locator("[aria-current]")).toHaveText(["Messages"]);
  await shot(office, "adm-message");
  await client.goto("/account");
  await expect(client.getByRole("link", { name: "You've got a new message from us" })).toBeVisible();
  await client.goto("/account/messages");
  await expect(client.getByRole("list", { name: "Messages" })).toContainText("glad to");
  await shot(client, "acc-messages");
});

test("the office sees the van problem and answers time off", async () => {
  await engineer.goto("/engineer/me");
  await engineer.fill("#from", "2027-02-15");
  await engineer.fill("#to", "2027-02-16");
  await engineer.fill("#off-note", run);
  await engineer.getByRole("button", { name: "Ask for time off" }).click();
  await expect(engineer.getByText(`Waiting for the office. ${run}`)).toBeVisible();
  await shot(engineer, "eng-me");
  await office.goto("/admin");
  await expect(office.getByText(`Nearside indicator out ${run}`)).toBeVisible();
  await shot(office, "adm-today");
  await office.getByRole("listitem").filter({ hasText: `Nearside indicator out ${run}` }).getByRole("button", { name: "Mark as sorted" }).click();
  await expect(office.getByText(`Nearside indicator out ${run}`)).toHaveCount(0);
  await office.getByRole("listitem").filter({ hasText: run }).getByRole("button", { name: "Approve" }).click();
  // The row itself, because the button changes its name while it saves.
  await expect(office.getByRole("listitem").filter({ hasText: run, has: office.getByRole("button") })).toHaveCount(0);
  await office.goto("/admin/diary?from=2027-02-15");
  await expect(office.getByText("Off: Demo Technician").first()).toBeVisible();
  await office.goto("/admin/stock");
  await shot(office, "adm-stock");
  await engineer.goto("/engineer/me");
  engineer.once("dialog", (d) => d.accept());
  await engineer.getByRole("listitem").filter({ hasText: run }).getByRole("button", { name: "Remove" }).click();
  await expect(engineer.getByRole("listitem").filter({ hasText: run })).toHaveCount(0);
});

test("nobody can reach what isn't theirs", async ({ browser }) => {
  const stranger = await newPage(browser);
  for (const path of ["/account", "/account/visits", "/engineer", `/engineer/jobs/${reference}`, "/admin/messages", "/admin/stock"]) {
    await stranger.goto(path);
    await expect(stranger).toHaveURL(/\/login\?as=/);
  }
  expect((await stranger.request.get(photo)).status()).toBe(404);
  expect(await (await stranger.request.get("/api/account/me")).json()).toBeNull();
  expect((await client.request.get(photo)).status()).toBe(200);

  // A client's sign-in opens nothing on the staff side, and another client sees none of this one's records.
  await client.goto("/admin");
  await expect(client).toHaveURL(/\/login\?as=admin/);
  await client.goto("/engineer");
  await expect(client).toHaveURL(/\/login\?as=engineer/);
  await signIn(stranger, "client", "client@demo.test", "AvorriaDemo2026!");
  expect((await stranger.request.get(photo)).status()).toBe(404);
  expect((await stranger.goto(`/account/receipt/${reference}`))!.status()).toBe(404);
  await stranger.goto("/account/visits");
  await expect(stranger.getByText(reference)).toHaveCount(0);
});

test("closing an account needs the password, then signs them out for good", async () => {
  await client.goto("/account/details");
  await client.getByText("Close my account").first().click();
  client.on("dialog", (d) => d.accept());
  await client.fill("#close-password", "wrong password");
  await client.getByRole("button", { name: "Close my account" }).click();
  await expect(client.getByText("That password isn't right")).toBeVisible();
  await client.fill("#close-password", password);
  await client.getByRole("button", { name: "Close my account" }).click();
  await expect(client).toHaveURL("http://127.0.0.1:3000/");
  await client.goto("/account");
  await expect(client).toHaveURL(/\/login\?as=client/);
});
