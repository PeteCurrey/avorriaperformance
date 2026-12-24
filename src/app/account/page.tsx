import Image from "next/image";
import Link from "next/link";
import { Box, Empty, Title } from "@/components/admin/ui";
import { PartQuestion, servicesOf, VisitRow } from "@/components/dash/ClientParts";
import { photo } from "@/data/photos";
import { bikeStatus, clientArea } from "@/lib/control/client-area";
import { offerPath, offersForEmail, offerTotal } from "@/lib/control/offers";
import { unreadForClient } from "@/lib/control/clients";
import { visitPath } from "@/lib/control/jobs";
import { formatGBP, getServiceBySlug } from "@/data/services";
import { niceDate, WINDOW_LABEL } from "@/lib/dates";

const SAYS = { new: "Waiting for us to confirm", confirmed: "Your next visit", in_progress: "We're working on it now" } as Record<string, string>;

export default async function AccountPage() {
  const { client, jobs, upcoming, toAnswer, bikes, past } = await clientArea();
  const next = upcoming[0];
  const due = bikes.filter((b) => b.passport?.entries[0]?.dueNext && !bikeStatus(b, jobs).next);
  const offers = await offersForEmail(client.email);
  const unread = unreadForClient(client);
  return (
    <>
      <Title action={<Link href="/book" className="btn btn-primary">Book a visit</Link>}>Hello, {client.name.split(" ")[0]}</Title>
      {unread > 0 && <p className="mb-6 border-l-4 border-livery pl-3"><Link href="/account/messages" className="underline underline-offset-4">You've got {unread === 1 ? "a new message" : `${unread} new messages`} from us</Link></p>}

      {toAnswer.length > 0 && (
        <section className="mb-8"><h2 className="font-display mb-4 text-2xl">We need a yes or no</h2><ul className="space-y-4">{toAnswer.map(({ job, part }) => <PartQuestion key={part.id} job={job} part={part} />)}</ul></section>
      )}

      {offers.map(({ id, data: o }) => (
        <section key={id} className="rounded-card mb-6 flex flex-wrap items-center justify-between gap-4 border-l-4 border-livery bg-raised p-5 sm:p-6">
          <div><h2 className="font-display text-xl">We're nearby on {niceDate(o.date)} at {o.time}</h2><p className="mt-1 text-muted">Your {o.bike.name} is due: {getServiceBySlug(o.serviceSlug)?.name}, {formatGBP(offerTotal(o))} before parts.</p></div>
          <Link href={offerPath(id)} className="btn btn-primary">See the offer</Link>
        </section>
      ))}

      <section className="theme-dark rounded-card relative mb-6 overflow-hidden bg-panel">
        <Image src={photo("vanDriveway").src} alt="" fill priority sizes="(max-width: 1023px) 100vw, 1100px" className="object-cover object-[60%_50%]" />
        <div aria-hidden="true" className="editorial-scrim-side absolute inset-0" />
        <div className="relative flex min-h-[300px] max-w-xl flex-col justify-end p-6 sm:p-8">
          {next ? (
            <>
              <p className="text-ink/85">{next.onWay && next.status === "confirmed" ? "We're on our way" : SAYS[next.status]}</p>
              <h2 className="font-display mt-2 text-4xl">{niceDate(next.date)}</h2>
              <p className="mt-2 text-lg">{next.status === "in_progress" ? "The van is with you" : next.time ? `Arriving about ${next.time}` : WINDOW_LABEL[next.window]}</p>
              <p className="mt-1 text-ink/85">{servicesOf(next)}</p>
              <div className="mt-6"><Link href={visitPath(next)} className="btn btn-primary">See or change this visit</Link></div>
            </>
          ) : (
            <>
              <h2 className="font-display text-4xl">Nothing booked just now</h2>
              <p className="mt-3 text-lg text-ink/85">Pick a day and the van comes to you.</p>
              <div className="mt-6"><Link href="/book" className="btn btn-primary">Book a visit</Link></div>
            </>
          )}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Box title="Your bikes">
          {bikes.length ? (
            <ul>
              {bikes.slice(0, 5).map((b) => {
                const { last, next: booked } = bikeStatus(b, jobs);
                return <li key={b.key} className="border-t border-line py-3">{b.name}{b.label && <span className="text-muted"> ({b.label})</span>}<span className="block text-sm text-muted">{booked ? `Booked for ${niceDate(booked.date)}` : last ? `Last seen ${niceDate(last.date, { day: "numeric", month: "long", year: "numeric" })}` : "Not seen yet"}</span></li>;
              })}
            </ul>
          ) : <Empty>Add your bikes and we'll keep a record for each one.</Empty>}
          <Link href="/account/bikes" className="mt-3 inline-block py-2 underline underline-offset-4">{bikes.length ? "All your bikes" : "Add a bike"}</Link>
        </Box>
        <Box title="Coming due">
          {due.length ? <ul>{due.map((b) => <li key={b.key} className="border-t border-line py-3">{b.name}<span className="block text-muted">{b.passport!.entries[0].dueNext}</span></li>)}</ul> : <Empty>After each visit, we'll note here what the bike needs next.</Empty>}
        </Box>
      </div>
      {past.length > 0 && <Box title="Recent visits" className="mt-6"><ul>{past.slice(0, 3).map((j) => <VisitRow key={j.reference} job={j} />)}</ul></Box>}
    </>
  );
}
