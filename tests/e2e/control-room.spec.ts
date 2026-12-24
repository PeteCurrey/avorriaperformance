import { expect, test, type Page } from "@playwright/test";

/** One customer and one team, from first message to published review. Runs in order, on one screen size. */
test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 1440, "One full run is enough");

const run = Date.now().toString(36);
const rider = `Test Rider ${run}`;
const email = `rider-${run}@example.test`;
let visit = "";
let reference = "";

async function shot(page: Page, name: string) {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: name !== "chat" && name !== "chat-form" });
}

async function signIn(page: Page, who: "owner" | "manager" | "technician") {
  await page.goto(`/login?as=${who === "technician" ? "engineer" : "admin"}`);
  await page.fill("#email", `${who}@demo.test`);
  await page.fill("#password", "AvorriaDemo2026!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Demo" })).toBeVisible();
}

test("the chat prices a visit, offers one add-on and sends the booking", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ask Robin" }).click();
  const say = async (text: string, expected: RegExp) => {
    await page.fill("#chat-text", text);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("log")).toContainText(expected);
  };
  await say("Regular service please", /£56 labour/);
  await say("road bike", /postcode/);
  await say("S10 3AB", /Standard Service is £43 more[\s\S]*keep it as it is\?/);
  await shot(page, "chat");
  await say("no thanks", /No problem, we.ll keep it as it is/);
  await say("12 January in the morning", /Here's your visit/);
  await page.fill("#chat-bike0", "Trek Domane");
  await page.fill("#chat-addressLine", "1 Test Street, on the drive");
  await page.fill("#chat-customerName", rider);
  await page.fill("#chat-customerEmail", email);
  await page.fill("#chat-customerPhone", "07700 900123");
  await shot(page, "chat-form");
  for (const box of await page.locator("#chat-panel input[type=checkbox]").all()) await box.check();
  await page.getByRole("button", { name: "Send booking request" }).click();
  await expect(page.getByText(/Request sent: AV-/)).toBeVisible();
  visit = (await page.getByRole("link", { name: "See your visit" }).getAttribute("href"))!;
  reference = visit.split("/")[2].split(".")[0];
});

test("admin is closed to anyone who isn't signed in", async ({ page }) => {
  for (const path of ["/admin", "/admin/jobs", `/admin/jobs/${reference}`, "/admin/team", "/admin/settings", "/admin/customers"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?as=admin/);
  }
  await page.fill("#email", "owner@demo.test");
  await page.fill("#password", "not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("don't match")).toBeVisible();
});

test("a manager confirms the visit and gives it to a technician", async ({ page }) => {
  await signIn(page, "manager");
  await page.goto(`/admin/jobs/${reference}`);
  await page.fill("#time", "09:15");
  await page.selectOption("#assignedTo", { label: "Demo Technician" });
  await page.getByRole("button", { name: "Confirm and tell the customer" }).click();
  await expect(page.getByRole("heading", { name: "Move the visit" })).toBeVisible();
  await shot(page, "job");
  await page.goto(visit);
  await expect(page.getByRole("heading", { name: "Your visit is booked" })).toBeVisible();
  await expect(page.getByText("arriving about 09:15")).toBeVisible();
  await page.goto("/admin/team");
  await expect(page.getByText("Your account can't open that page")).toBeVisible();
});

test("the technician sees only their own work and asks about a part", async ({ page }) => {
  await signIn(page, "technician");
  await expect(page).toHaveURL(/\/engineer$/);
  for (const path of ["/admin", "/admin/customers", "/admin/messages", "/admin/stock", "/admin/enquiries", "/admin/reports", "/admin/settings", "/admin/team", "/admin/jobs/new"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/engineer(\?|$)/);
  }
  await page.goto(`/engineer/jobs/${reference}`);
  await expect(page.getByRole("button", { name: "Cancel visit" })).toHaveCount(0);
  await page.getByRole("button", { name: "Start work" }).click();
  await expect(page.getByRole("button", { name: "Finish and tell the customer" })).toBeVisible();
  await page.fill("#part-name", "New chain");
  await page.fill("#part-price", "34.50");
  await page.fill("#part-reason", "0.75% stretched");
  await page.getByRole("button", { name: "Ask the customer" }).click();
  await expect(page.getByText("Waiting for an answer")).toBeVisible();
});

test("the customer approves the part on their own page", async ({ page }) => {
  await page.goto(visit);
  await expect(page.getByText("0.75% stretched")).toBeVisible();
  await shot(page, "visit");
  await page.getByRole("button", { name: "Yes, fit it" }).click();
  await expect(page.getByText("£105.50")).toBeVisible();
  await expect(page.getByRole("button", { name: "Yes, fit it" })).toHaveCount(0);
  expect((await page.goto(`${visit}x`))!.status()).toBe(404);
});

test("the technician finishes, which writes the Passport", async ({ page }) => {
  await signIn(page, "technician");
  await page.goto(`/engineer/jobs/${reference}`);
  await page.getByRole("button", { name: "Finish and tell the customer" }).click();
  await expect(page.getByText("Write what was done on each bike first")).toBeVisible();
  await page.fill("#chain-0", "0.75");
  await page.fill("#work-0", "Full service, new chain fitted.");
  await page.fill("#due-0", "Brake pads in about 500 miles");
  await page.getByRole("button", { name: "Save this bike" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Finish and tell the customer" }).click();
  await expect(page.getByRole("link", { name: "Open Passport" })).toBeVisible();
  await page.getByRole("link", { name: "Open Passport" }).click();
  await expect(page.getByRole("heading", { name: "Trek Domane" })).toBeVisible();
  await expect(page.getByText("Parts fitted: New chain")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(rider);
  await shot(page, "passport");
});

test("a review goes live only after the owner publishes it", async ({ page }) => {
  const quote = `Lovely job, bike runs like new. ${run}`;
  await page.goto(visit);
  await page.fill("#review-quote", quote);
  await page.fill("#review-name", "Test R.");
  await page.getByRole("button", { name: "Send review" }).click();
  await expect(page.getByText("Thank you. We'll read it")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(quote)).toHaveCount(0);

  await signIn(page, "owner");
  await page.goto("/admin/site");
  const row = page.getByRole("listitem").filter({ hasText: quote });
  await row.getByRole("button", { name: "Publish" }).click();
  await expect(row.getByRole("button", { name: "Hide" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByText(quote)).toBeVisible();

  await page.goto("/admin/site");
  page.on("dialog", (d) => d.accept());
  await row.getByRole("button", { name: "Delete" }).click();
  await expect(row).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByText(quote)).toHaveCount(0);
});

test("an owner invites someone, and can take their access away", async ({ page, browser }) => {
  await signIn(page, "owner");
  for (const [path, name] of [["", "today"], ["/diary?from=2027-01-12", "diary"], ["/customers", "customers"], ["/chats", "chats"], ["/reports", "reports"], ["/site", "site"], ["/settings", "settings"], ["/enquiries", "enquiries"], ["/messages", "messages"], ["/stock", "stock"], ["/me", "me"]]) {
    await page.goto(`/admin${path}`);
    await expect(page.locator("h1")).toBeVisible();
    await shot(page, `admin-${name}`);
  }
  await page.goto("/admin/team");
  await page.fill("#new-name", `New Starter ${run}`);
  await page.fill("#new-email", `starter-${run}@example.test`);
  await page.getByRole("button", { name: "Add and send a password link" }).click();
  const link = await page.getByLabel("One-time link").inputValue();
  await shot(page, "team");

  const theirs = await (await browser.newContext()).newPage();
  const join = `/admin/join${new URL(link).hash}`;
  await theirs.goto(`http://127.0.0.1:3000${join}`);
  await theirs.fill("#password", "correct horse battery");
  await theirs.getByRole("button", { name: "Save and sign in" }).click();
  await expect(theirs.getByRole("heading", { name: "Hello, New" })).toBeVisible();

  const again = await (await browser.newContext()).newPage();
  await again.goto(`http://127.0.0.1:3000${join}`);
  await again.fill("#password", "another long password");
  await again.getByRole("button", { name: "Save and sign in" }).click();
  await expect(again.getByText("expired or been used")).toBeVisible();

  await page.reload();
  const card = page.locator("section").filter({ has: page.getByRole("heading", { name: `New Starter ${run}` }) });
  await card.getByRole("button", { name: "Turn off access" }).click();
  await expect(card.getByText("Access is off.")).toBeVisible();
  await theirs.goto("http://127.0.0.1:3000/admin");
  await expect(theirs).toHaveURL(/\/login\?as=admin/);
});

test("pausing bookings stops the form, the chat and the server", async ({ page, request }) => {
  await signIn(page, "owner");
  await page.goto("/admin/settings");
  const box = page.getByLabel("Pause online booking, on the form and in the chat");
  try {
    await box.check();
    await page.getByRole("button", { name: "Save booking rules" }).click();
    await expect(page.getByText("Saved. The website is updated.")).toBeVisible();
    await page.goto("/book");
    await expect(page.getByText("Online booking is paused")).toBeVisible();
    expect((await (await request.get("/api/availability")).json()).paused).toBe(true);
  } finally {
    await page.goto("/admin/settings");
    await box.uncheck();
    await page.getByRole("button", { name: "Save booking rules" }).click();
    await expect(page.getByText("Saved. The website is updated.")).toBeVisible();
  }
});
