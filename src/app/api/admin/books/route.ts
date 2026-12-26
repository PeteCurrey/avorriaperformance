import { NextRequest, NextResponse } from "next/server";
import { incomeOf, vatOn } from "@/lib/control/money";
import { openBooks } from "@/lib/control/office";
import { can, currentStaff } from "@/lib/control/staff";
import { csv, download } from "@/lib/csv";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const pounds = (pence: number) => (pence / 100).toFixed(2);

/** Every sale and cost between two dates, for the accountant. */
export async function GET(request: NextRequest) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "money")) return NextResponse.redirect(new URL("/login?as=admin", request.url));
  const from = request.nextUrl.searchParams.get("from") ?? "";
  const to = request.nextUrl.searchParams.get("to") ?? "";
  if (!DATE.test(from) || !DATE.test(to) || to < from) return new Response("Pick a start and end date.", { status: 400 });
  const books = await openBooks();
  const within = (d: string) => d >= from && d <= to;
  const rows = [
    ...incomeOf(books).filter((i) => within(i.date)).map((i) => [i.date, "Income", i.what, i.customer, i.ref, "", pounds(i.pence - i.vatPence), pounds(i.vatPence), pounds(i.pence), "", vatOn(books.money, i.date) ? "Yes" : "No"]),
    ...books.costs.map((c) => c.data).filter((c) => within(c.date)).map((c) => [c.date, "Cost", c.what, c.supplier, "", c.category, pounds(c.pence - c.vatPence), pounds(c.vatPence), pounds(c.pence), c.method, vatOn(books.money, c.date) ? "Yes" : "No"]),
  ].sort((a, b) => a[0].localeCompare(b[0]));
  return download(csv([["Date", "Type", "What", "Customer or supplier", "Reference", "Category", "Before VAT", "VAT", "Total", "Paid by", "VAT registered then"], ...rows]), `avorria-books-${from}-to-${to}.csv`);
}
