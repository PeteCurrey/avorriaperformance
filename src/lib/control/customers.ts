import { clientId, type ClientRecord } from "@/lib/control/clients";
import { jobTotal, listJobs, type Job } from "@/lib/control/jobs";
import type { Invoice, Party, Quote } from "@/lib/control/money";
import { getFile, invoicesFor, quotesFor, type CustomerFile, type Lead } from "@/lib/control/office";
import { getRow, listAll, listRowsBy, type Row } from "@/lib/control/store";

export interface Customer {
  id: string;
  party: Party;
  /** Newest first. */
  jobs: Job[];
  account: ClientRecord | null;
}

export interface CustomerPage extends Customer {
  file: CustomerFile;
  quotes: Row<Quote>[];
  invoices: Row<Invoice>[];
  leads: Row<Lead>[];
}

const partyOf = (account: ClientRecord | null, job: Job | undefined, email: string): Party => ({
  name: job?.customer.name || account?.name || email,
  company: account?.company ?? "",
  email,
  phone: job?.customer.phone || account?.phone || "",
  address: job ? `${job.address}\n${job.postcode}` : [account?.address, account?.postcode].filter(Boolean).join("\n"),
});

/** Everyone we've worked for, been asked by or are quoting, newest contact first. */
export async function listCustomers(): Promise<Customer[]> {
  const [jobs, accounts, files] = await Promise.all([listJobs(), listAll<ClientRecord>("clients").catch(() => []), listAll<CustomerFile>("crm").catch(() => [])]);
  const byEmail = new Map<string, Job[]>();
  for (const job of jobs.sort((a, b) => b.date.localeCompare(a.date))) byEmail.set(job.customer.email, [...(byEmail.get(job.customer.email) ?? []), job]);
  const known = new Map(accounts.filter((a) => a.data.passwordHash).map((a) => [a.data.email, a.data]));
  const emails = new Set([...byEmail.keys(), ...known.keys(), ...files.map((f) => f.data.email)]);
  return [...emails].map((email) => {
    const mine = byEmail.get(email) ?? [];
    const account = known.get(email) ?? null;
    return { id: clientId(email), party: partyOf(account, mine[0], email), jobs: mine, account };
  });
}

export const spentBy = (c: Pick<Customer, "jobs">) => c.jobs.filter((j) => j.status === "done").reduce((n, j) => n + jobTotal(j), 0);

/** Everything on one person. Ids come from the email, so the address itself never appears in a link. */
export async function getCustomer(id: string): Promise<CustomerPage | null> {
  if (!/^c-[0-9a-f]{40}$/.test(id)) return null;
  const [found, file, leads] = await Promise.all([listCustomers(), getFile(id).catch(() => null), listAll<Lead>("leads").catch(() => [])]);
  const theirs = leads.filter((l) => l.data.customer.email && clientId(l.data.customer.email) === id);
  let customer = found.find((c) => c.id === id);
  if (!customer) {
    // Someone we're quoting who hasn't had a visit yet.
    const [invoices, quotes] = await Promise.all([listAll<Invoice>("invoices").catch(() => []), listAll<Quote>("quotes").catch(() => [])]);
    const party = [...theirs, ...quotes, ...invoices].map((r) => r.data.customer).find((p) => p.email && clientId(p.email) === id);
    if (!party) return null;
    customer = { id, party, jobs: [], account: (await getRow<ClientRecord>("clients", id).catch(() => null))?.data ?? null };
  }
  const { email } = customer.party;
  const [quotes, invoices] = await Promise.all([quotesFor(email).catch(() => []), invoicesFor(email).catch(() => [])]);
  return { ...customer, file: file ?? { email, tags: [], notes: [] }, quotes, invoices, leads: theirs };
}

export const messagesWith = async (email: string) => (await listRowsBy<ClientRecord>("clients", ["email"], email).catch(() => []))[0]?.data.messages ?? [];
