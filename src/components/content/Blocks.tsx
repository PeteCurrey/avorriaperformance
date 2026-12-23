import type { ReactNode } from "react";
import Image from "next/image";
import { PHOTOS, photo, type PhotoId } from "@/data/photos";

export const WRAP = "mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12";

export function Photo({ id, className = "aspect-[4/3]", sizes = "(max-width: 1024px) 100vw, 50vw", priority }: { id: PhotoId; className?: string; sizes?: string; priority?: boolean }) {
  return (
    <div className={`rounded-card relative overflow-hidden ${className}`}>
      <Image src={PHOTOS[id].src} alt={PHOTOS[id].alt} fill priority={priority} sizes={sizes} className="object-cover" style={{ objectPosition: photo(id).focus }} />
    </div>
  );
}

/** Full-width photo with a line of text over it. Stays square-edged because it touches both sides of the screen. */
export function PhotoBand({ id, title, children }: { id: PhotoId; title: string; children?: ReactNode }) {
  return (
    <section className="theme-dark relative flex min-h-[420px] items-end overflow-hidden bg-panel lg:min-h-[560px]">
      <div className="band-photo absolute inset-0">
        <Image src={PHOTOS[id].src} alt={PHOTOS[id].alt} fill sizes="100vw" className="object-cover" style={{ objectPosition: photo(id).focus }} />
      </div>
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-panel via-panel/60 to-transparent" />
      <div className={`${WRAP} relative w-full pb-10 pt-40 lg:pb-14`}>
        <h2 className="font-display max-w-2xl text-3xl sm:text-5xl">{title}</h2>
        {children && <div className="mt-4 max-w-xl text-lg">{children}</div>}
      </div>
    </section>
  );
}

export interface Item {
  title: string;
  body: string;
}

export function Points({ items, columns = 3 }: { items: Item[]; columns?: 2 | 3 | 4 }) {
  const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[columns];
  return (
    <ul className={`grid gap-x-10 gap-y-8 ${cols}`}>
      {items.map((x) => (
        <li key={x.title} className="border-t border-ink pt-4">
          <h3 className="font-display text-xl">{x.title}</h3>
          <p className="mt-2 text-muted">{x.body}</p>
        </li>
      ))}
    </ul>
  );
}

/** Numbered only because the order matters. */
export function Steps({ items }: { items: Item[] }) {
  return (
    <ol>
      {items.map((x, i) => (
        <li key={x.title} className="grid grid-cols-[2.25rem_1fr] border-t border-line py-5">
          <span className="font-display text-xl text-accent" aria-hidden="true">{i + 1}</span>
          <div>
            <h3 className="text-xl">{x.title}</h3>
            <p className="mt-1 text-muted">{x.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function QuestionList({ items }: { items: Array<{ q: string; a: string }> }) {
  return (
    <dl>
      {items.map((x) => (
        <div key={x.q} className="border-t border-line py-5">
          <dt className="text-lg">{x.q}</dt>
          <dd className="mt-1 text-muted">{x.a}</dd>
        </div>
      ))}
    </dl>
  );
}
