import { expect, test, type Page } from "@playwright/test";

/** One item from the stock list to the website, into a booking and onto the bill. */
test.describe.configure({ mode: "serial" });
test.skip(({ viewport }) => viewport?.width !== 1440, "One full run is enough");

const run = Date.now().toString(36);
const item = `Test sealant ${run}`;
let visit = "";

async function signIn(page: Page) {
  await page.goto("/login?as=admin");
  await page.fill("#email", "owner@demo.test");
  await page.fill("#password", "AvorriaDemo2026!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Demo" })).toBeVisible();
}

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};

test("the owner puts something on the shelf", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/stock");
  await page.fill("#new-name", item);
  await page.fill("#new-price", "15");
  await page.fill("#new-quantity", "5");
  await page.selectOption("#new-shelf", "care");
  await page.fill("#new-about", "Enough for both tyres");
  await shot(page, "stock");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText(item).first()).toBeVisible();
});

test("a customer adds it to a visit", async ({ page }) => {
  await page.goto("/van-shop");
  await expect(page.getByText(item)).toBeVisible();
  await shot(page, "van-shop");
  await page.getByRole("link", { name: `Add ${item} to a visit` }).click();
  await expect(page.getByRole("checkbox", { name: new RegExp(item) })).toBeChecked();
  await page.fill("#postcode", "S10 3AB");
  await page.fill("#addressLine", "1 Test Street");
  await page.fill("#bike-1-model", "Trek Domane");
  await page.fill("#preferredDate", "2027-01-19");
  await page.getByRole("group", { name: "Arrival time" }).getByRole("radio").first().check();
  await page.fill("#customerName", `Shop Rider ${run}`);
  await page.fill("#customerEmail", `shop-${run}@example.test`);
  await page.fill("#customerPhone", "07700900123");
  for (const box of await page.locator("form input[type=checkbox][required]").all()) await box.check();
  // £56 labour, £15 call-out and £15 from the shop, which doesn't count towards a free call-out.
  await expect(page.getByRole("complementary")).toContainText("£86");
  await shot(page, "book");
  await page.getByRole("button", { name: "Request this visit" }).click();
  await expect(page.getByText("We've got your request").first()).toBeVisible();
  await page.getByRole("link", { name: "See your visit" }).click();
  await expect(page.getByText(item)).toBeVisible();
  await expect(page.getByText("£86")).toBeVisible();
  await shot(page, "visit");
  visit = new URL(page.url()).pathname.split("/").pop()!.split(".")[0];
});

test("the team sells one more, then takes one off", async ({ page }) => {
  await signIn(page);
  await page.goto(`/admin/jobs/${visit}`);
  await page.getByText("Sell something from the shelf").click();
  await page.selectOption("#shelf-item", { label: `${item}, £15 (5 left)` });
  await page.getByRole("button", { name: "Add to the bill" }).click();
  await expect(page.getByText("£101").first()).toBeVisible();
  await shot(page, "job");
  await page.getByRole("button", { name: "They don't want it" }).first().click();
  await expect(page.getByText("£86").first()).toBeVisible();
});

test("the owner takes it off the list", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/stock");
  const row = page.getByRole("listitem").filter({ hasText: item });
  await row.getByText("Change or remove").click();
  await row.getByRole("button", { name: "Remove from the list" }).click();
  await expect(page.getByText(item)).toHaveCount(0);
  await page.goto("/van-shop");
  await expect(page.getByText(item)).toHaveCount(0);
});
