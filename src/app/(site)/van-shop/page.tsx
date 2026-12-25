import type { Metadata } from "next";
import Link from "next/link";
import { Photo, PhotoBand, WRAP } from "@/components/content/Blocks";
import { PageHero } from "@/components/layout/PageHero";
import { formatGBP } from "@/data/services";
import { SHELVES } from "@/data/van-shop";
import { listShelf } from "@/lib/control/field";

export const metadata: Metadata = {
  title: "The van shop",
  description: "A small shop inside the Avorria Performance van: everyday spares, ride fuel, bags, tools and lights, brought along with your bike service.",
  alternates: { canonical: "/van-shop" },
};

export const dynamic = "force-dynamic";

export default async function VanShopPage() {
  const items = await listShelf();
  return (
    <>
      <PageHero photo="vanShop" size="half" title="A small shop, inside the workshop" intro="We come to service your bike. While we're there, you can pick up what you need for the next ride." />

      <section>
        <div className={`${WRAP} py-16 lg:py-24`}>
          <h2 className="font-display text-3xl sm:text-4xl">On the shelves</h2>
          <p className="mt-3 max-w-2xl text-lg text-muted">
            It's a short list on purpose. Tools and parts take up most of the van, so everything else has to be worth the space.
          </p>
          <div className="mt-10 grid gap-x-12 gap-y-12 lg:grid-cols-2">
            {SHELVES.map((shelf) => {
              const here = items.filter((i) => i.shelf === shelf.id);
              return (
                <div key={shelf.id} className="border-t border-ink pt-5">
                  <h3 className="font-display text-2xl">{shelf.name}</h3>
                  <p className="mt-2 max-w-lg text-muted">{shelf.body}</p>
                  {here.length > 0 && (
                    <ul className="mt-5">
                      {here.map((i) => (
                        <li key={i.id} className="grid grid-cols-[1fr_auto] items-center gap-x-6 border-t border-line py-4">
                          <span>
                            <span className="text-lg">{i.name}</span>
                            {i.about && <span className="block text-sm text-muted">{i.about}</span>}
                          </span>
                          <span className="text-right">
                            <span className="block font-mono text-lg">{formatGBP(i.pence)}</span>
                            <Link href={`/book?shop=${encodeURIComponent(i.id)}`} aria-label={`Add ${i.name} to a visit`} className="inline-block py-1 text-sm underline underline-offset-4">Add to a visit</Link>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-raised">
        <div className={`${WRAP} grid gap-12 py-16 lg:grid-cols-2 lg:items-center lg:gap-20 lg:py-20`}>
          <Photo id="vanDriveway" className="aspect-[3/2]" />
          <div>
            <h2 className="font-display text-3xl sm:text-4xl">How it works</h2>
            <dl className="mt-6">
              {[
                ["Ask when you book", "If something's listed, add it to your visit and we'll put it aside."],
                ["Or look on the day", "The shelves are just inside the rear doors. Ask what suits your bike, or leave us to it."],
                ["Pay with the service", "It goes on the same bill. Changed your mind? Say so on the day and we'll take it off."],
              ].map(([title, body]) => (
                <div key={title} className="border-t border-line py-5">
                  <dt className="text-xl">{title}</dt>
                  <dd className="mt-1 text-muted">{body}</dd>
                </div>
              ))}
            </dl>
            <Link href="/book" className="btn btn-primary mt-4">Book a visit</Link>
          </div>
        </div>
      </section>

      <PhotoBand id="vanEvent" title="A bigger shop for bigger days">
        <p>For events, clubs and workplaces we can bring a trailer as well. The van stays a workshop, and there's room for more on display.</p>
        <Link href="/business#enquiry" className="btn btn-primary mt-6">Ask about your day</Link>
      </PhotoBand>
    </>
  );
}
