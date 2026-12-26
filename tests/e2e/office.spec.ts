import { expect, test, type Page } from "@playwright/test";

/** Running the business for a day: an enquiry becomes a sale, a quote, an invoice and profit, with costs, parts and paperwork kept up as we go. */
test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 1440, "One full run is enough");

const run = Date.now().toString(36);
const acme = `Acme ${run}`;
let office: Page, customer: Page, engineer: Page;
let quoteUrl = "", invoiceUrl = "";

async function shot(page: Page, name: string) {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-m.png`, fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `${name} fits a phone`).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 1440, height: 900 });
}

test.beforeAll(async ({ browser }) => {
  const open = async (ip: string) => (await browser.newContext({ baseURL: "http://127.0.0.1:3000", viewport: { width: 1440, height: 900 }, extraHTTPHeaders: { "x-forwarded-for": ip } })).newPage();
  [office, customer, engineer] = await Promise.all([open("203.0.113.81"), open("203.0.113.82"), open("203.0.113.83")]);
  for (const [page, who] of [[office, "manager"], [engineer, "technician"]] as const) {
    await page.goto("/login?as=admin");
    await page.fill("#email", `${who}@demo.test`);
    await page.fill("#password", "AvorriaDemo2026!");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).not.toHaveURL(/login/);
  }
});

test("the business details and money settings go in once", async () => {
  await office.goto("/admin/settings");
  await office.fill("[name=legalName]", "Test Trading Ltd");
  await office.locator("[name=address]").fill("1 Test Yard\nS1 1AA");
  await office.locator("form", { has: office.locator("[name=legalName]") }).getByRole("button").first().click();
  await expect(office.getByText("Saved").first()).toBeVisible();
  await office.goto("/admin/money");
  await office.fill("#target", "4000");
  await office.fill("#payee", "Test Trading Ltd");
  await office.fill("#sortCode", "00-00-00");
  await office.fill("#account", "0000");
  await office.locator("#settings").getByRole("button", { name: "Save" }).click();
  await expect(office.getByText("An account number has eight digits.")).toBeVisible();
  await office.fill("#account", "00000000");
  await office.locator("#settings").getByRole("button", { name: "Save" }).click();
  await expect(office.getByText("Saved.")).toBeVisible();
});

test("an enquiry becomes a sale", async ({ request }) => {
  const res = await request.post("/api/enquiries", { data: { audienceType: "employer-workplace", organisationName: acme, contactName: `Sam ${run}`, contactEmail: `sam-${run}@example.test`, contactPhone: "07700 900321", fleetSize: "12", locations: "Sheffield", bicycleTypes: "Hybrids", requirements: "Can you service our pool bikes twice a year?" } });
  expect(res.ok(), await res.text()).toBeTruthy();
  await office.goto("/admin/enquiries");
  const row = office.getByRole("listitem").filter({ hasText: acme });
  await row.getByText("Write a reply").click();
  await row.getByRole("button", { name: "Draft it for me" }).click();
  await expect(row.getByLabel("Your reply")).toHaveValue(new RegExp(`Hi Sam,[\\s\\S]*${acme}`));
  await shot(office, "office-enquiry");
  await row.getByRole("button", { name: "Add to sales" }).click();
  await expect(office.getByRole("heading", { name: acme })).toBeVisible();
  await office.fill("#value", "1200");
  await office.fill("#next", "Send a quote");
  await office.locator("form", { has: office.locator("#stage") }).getByRole("button", { name: "Save" }).click();
  await expect(office.getByText("Saved.")).toBeVisible();
  await shot(office, "office-sale");
});

test("a quote goes out, and the customer says yes online", async () => {
  await office.getByRole("link", { name: "Write a quote" }).click();
  await expect(office.locator("#company")).toHaveValue(acme);
  await office.fill("#title", "Servicing for 12 pool bikes");
  await office.fill("[name=lineText]", "Essential Service");
  await office.fill("[name=lineQty]", "12");
  await office.fill("[name=linePrice]", "50");
  await office.getByRole("button", { name: "Add a line" }).click();
  await office.locator("[name=lineText]").nth(1).fill("Fleet discount");
  await office.locator("[name=linePrice]").nth(1).fill("-60");
  await expect(office.getByText("£540")).toBeVisible();
  await shot(office, "office-quote-new");
  await office.getByRole("button", { name: "Save the draft" }).click();
  await expect(office.getByRole("heading", { name: /^Quote Q-\d{4}$/ })).toBeVisible();
  await customer.goto(office.url().replace("/admin/quotes/", "/quote/"));
  await expect(customer.getByRole("heading", { name: "We're changing this quote" })).toBeVisible();
  await office.getByRole("button", { name: "Send to Sam" }).click();
  await expect(office.getByLabel("One-time link")).toHaveCount(0);
  await expect(office.getByRole("button", { name: "Send again" })).toBeVisible();
  quoteUrl = office.url().replace("/admin/quotes/", "/quote/");
  await customer.goto(quoteUrl);
  await expect(customer.getByRole("heading", { name: "Happy to go ahead?" })).toBeVisible();
  await shot(customer, "quote-public");
  await customer.fill("#name", "Sam Buyer");
  await customer.getByRole("button", { name: "Accept the quote" }).click();
  await expect(customer.getByText("Accepted by Sam Buyer")).toBeVisible();
  await office.reload();
  await shot(office, "office-quote");
});

test("the invoice is issued once, paid and counted", async () => {
  await office.getByRole("button", { name: "Make the invoice" }).click();
  await expect(office.getByRole("heading", { name: "Draft invoice" })).toBeVisible();
  invoiceUrl = office.url().replace("/admin/invoices/", "/invoice/");
  expect((await customer.goto(invoiceUrl))!.status()).toBe(404);
  await shot(office, "office-invoice-draft");
  office.once("dialog", (d) => d.accept());
  await office.getByRole("button", { name: "Issue and send" }).click();
  await expect(office.getByRole("heading", { name: /^Invoice INV-\d{4}$/ })).toBeVisible();
  await customer.goto(invoiceUrl);
  await expect(customer.getByText("£540 to pay by")).toBeVisible();
  await expect(customer.getByText("Test Trading Ltd").first()).toBeVisible();
  await shot(customer, "invoice-public");
  await office.fill("#price", "140");
  await office.getByRole("button", { name: "Record the payment" }).click();
  await expect(office.getByText("£400 still to come.")).toBeVisible();
  await shot(office, "office-invoice");
  await office.goto("/admin/invoices");
  await expect(office.getByRole("link", { name: new RegExp(acme) })).toBeVisible();
  await shot(office, "office-invoices");
});

test("a finished visit can be billed on an invoice", async ({ request }) => {
  const res = await request.post("/api/bookings", { headers: { "x-forwarded-for": "203.0.113.84" }, data: { postcode: "S10 3AB", serviceLocation: "home", addressLine: "4 Test Lane", bikes: [{ bicycleType: "road", makeAndModel: "Trek Domane", serviceSlug: "essential-service", extraIds: [] }], preferredDate: "2027-01-13", preferredWindow: "morning", customerName: `Lee ${run}`, customerEmail: `lee-${run}@example.test`, customerPhone: "07700 900123", acceptedTerms: true, requestedEarlyStart: true, acceptedAdditionalWorkPolicy: true } });
  const { reference } = await res.json();
  await office.goto(`/admin/jobs/${reference}`);
  await office.getByRole("button", { name: "Confirm and tell the customer" }).click();
  await office.getByRole("button", { name: "Start work" }).click();
  await expect(office.getByRole("button", { name: "Finish and tell the customer" })).toBeVisible();
  await office.fill("#work-0", "Serviced.");
  await office.getByRole("button", { name: "Save this bike" }).click();
  await expect(office.getByText("Saved.", { exact: true })).toBeVisible();
  await office.getByRole("button", { name: "Finish and tell the customer" }).click();
  await office.getByRole("button", { name: "Make an invoice" }).click();
  await expect(office.getByText("These come from the visits")).toBeVisible();
  await office.goto(`/admin/jobs/${reference}`);
  await expect(office.getByRole("link", { name: "Open the draft" })).toBeVisible();
});

test("costs, regular costs and a receipt go in", async () => {
  await office.goto("/admin/costs");
  await office.setInputFiles("input[type=file]", "public/images/share.jpg");
  await expect(office.getByText("Photo attached.")).toBeVisible();
  await office.fill("#cost-what", `Diesel ${run}`);
  await office.fill("#cost-price", "72.40");
  await office.selectOption("#cost-category", "Fuel");
  await office.getByRole("button", { name: "Add the cost" }).click();
  await expect(office.getByText("Added.")).toBeVisible();
  const receipt = (await office.getByRole("listitem").filter({ hasText: `Diesel ${run}` }).getByRole("link", { name: "Receipt" }).getAttribute("href"))!;
  expect((await office.request.get(receipt)).headers()["content-type"]).toBe("image/jpeg");
  expect((await customer.request.get(receipt)).status()).toBe(404);
  await office.getByText("Add a regular cost").click();
  await office.fill("#regular-what", `Insurance ${run}`);
  await office.fill("#regular-price", "95");
  await office.selectOption("#regular-category", "Insurance");
  await office.getByRole("button", { name: "Add", exact: true }).click();
  await expect(office.getByRole("listitem").filter({ hasText: `Insurance ${run}` })).toHaveCount(2);
  await shot(office, "office-costs");
});

test("parts are ordered, arrive, and land in stock and costs", async () => {
  await office.goto("/admin/stock");
  await office.fill("#new-name", `Chain ${run}`);
  await office.fill("#new-price", "34");
  await office.fill("#new-quantity", "0");
  await office.fill("#new-lowAt", "2");
  await office.getByRole("button", { name: "Add", exact: true }).click();
  await office.goto("/admin/orders");
  await office.fill("#new-name", `Parts ${run}`);
  await office.getByRole("button", { name: "Add", exact: true }).click();
  await office.selectOption("#supplierId", { label: `Parts ${run}` });
  const part = office.getByRole("listitem").filter({ hasText: `Chain ${run}` });
  await expect(part.getByLabel("Order")).toHaveValue("5");
  await part.getByLabel("Cost each (£)").fill("12");
  await shot(office, "office-orders");
  await office.getByRole("button", { name: "Make the order" }).click();
  await office.getByRole("button", { name: "I've ordered it myself" }).click();
  await office.fill("#vat", "12");
  await shot(office, "office-order");
  await office.getByRole("button", { name: "Book it in" }).click();
  await expect(office.getByText("All in", { exact: true })).toBeVisible();
  await office.goto("/admin/stock");
  await expect(office.getByRole("listitem").filter({ hasText: `Chain ${run}` }).first()).toContainText("5");
});

test("renewals, notes and figures", async () => {
  await office.goto("/admin/renewals");
  await office.fill("#new-what", `MOT ${run}`);
  await office.fill("#new-due", new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  await office.getByRole("button", { name: "Add", exact: true }).click();
  await expect(office.getByRole("listitem").filter({ hasText: `MOT ${run}` })).toContainText("Soon");
  await shot(office, "office-renewals");
  await office.goto("/admin/customers");
  await office.locator("summary").filter({ hasText: `Lee ${run}` }).click();
  await office.locator("details[open]").getByRole("link", { name: "Open their record" }).click();
  await office.fill("#what", "Prefers mornings.");
  await office.getByRole("button", { name: "Add", exact: true }).first().click();
  await expect(office.getByRole("listitem").filter({ hasText: "Prefers mornings." })).toBeVisible();
  await shot(office, "office-customer");
  await office.goto("/admin/money");
  await expect(office.getByText("Where the money went")).toBeVisible();
  await shot(office, "office-money");
  const book = await office.request.get("/api/admin/books?from=2020-01-01&to=2030-01-01");
  expect(await book.text()).toContain(`Diesel ${run}`);
  await office.goto("/admin/reports");
  await shot(office, "office-figures");
  await office.goto("/admin/sales");
  await shot(office, "office-sales");
});

test("Morgan answers from the records, and saves only when asked", async () => {
  await office.goto("/admin");
  await expect(office.getByRole("link", { name: new RegExp(`MOT ${run}`) })).toBeVisible();
  await shot(office, "office-today");
  await office.getByLabel(/Ask Morgan/).fill("Who owes us money?");
  await office.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(office.getByRole("log")).toContainText(/owed in total/);
  await expect(office.getByRole("log").getByRole("link", { name: acme })).toHaveAttribute("href", /\/admin\/invoices\//);
  await office.getByRole("textbox", { name: "Ask Morgan" }).fill(`Remind me to call Lee ${run} tomorrow`);
  await office.keyboard.press("Enter");
  const card = office.getByRole("region", { name: "Add a task" });
  await expect(card).toBeVisible();
  await shot(office, "office-morgan");
  await card.getByRole("button", { name: "Add it" }).click();
  await expect(card.getByText("Added to your tasks.")).toBeVisible();
  await office.goto("/admin/tasks");
  const task = office.getByRole("listitem").filter({ hasText: `Call Lee ${run} tomorrow` });
  await expect(task).toHaveCount(1);
  await shot(office, "office-tasks");
  await task.getByRole("button", { name: "Done" }).click();
  await expect(task.getByRole("button", { name: "Undo" })).toBeVisible();
});

test("the phone menu opens, and engineers can't get in", async () => {
  await office.setViewportSize({ width: 390, height: 844 });
  await office.goto("/admin");
  const nav = office.getByRole("navigation", { name: "Admin" });
  await expect(nav.getByRole("link", { name: "Invoices" })).toBeHidden();
  await nav.getByRole("button").click();
  if (process.env.SHOTS) await office.screenshot({ path: `${process.env.SHOTS}/office-menu-m.png`, fullPage: false });
  await nav.getByRole("link", { name: "Invoices" }).click();
  await expect(office.getByRole("heading", { name: "Invoices", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Costs" })).toBeHidden();
  await engineer.goto("/admin/money");
  await expect(engineer).toHaveURL(/\/engineer/);
  expect((await engineer.request.post("/api/admin/ask", { data: { messages: [{ role: "user", text: "Who owes us money?" }] } })).status()).toBe(401);
  expect(await (await engineer.request.get("/api/admin/books?from=2020-01-01&to=2030-01-01")).text()).not.toContain("Diesel");
});
