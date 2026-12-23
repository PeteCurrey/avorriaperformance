import Link from "next/link";
import Image from "next/image";
import { Check } from "lucide-react";
import { PHOTOS, type PhotoId } from "@/data/photos";
import { getServiceBySlug, priceLabel } from "@/data/services";

/** Photo card. Hovering or tabbing to it lifts a short list of what's included over the photo. */
export function ServiceCard({ slug, photo, note, sizes }: { slug: string; photo: PhotoId; note?: string; sizes: string }) {
  const s = getServiceBySlug(slug)!;
  return (
    <Link href={s.routePath} className="service-card group block">
      <div className="rounded-card relative aspect-[4/3] overflow-hidden">
        <Image src={PHOTOS[photo].src} alt={PHOTOS[photo].alt} fill sizes={sizes} className="object-cover" />
        <div aria-hidden="true" className="card-reveal theme-dark absolute inset-0 flex flex-col justify-end bg-panel/85 p-5">
          <ul className="space-y-1.5 text-[15px]">
            {s.includedChecks.slice(0, 3).map((x) => (
              <li key={x} className="flex gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-accent" />{x}</li>
            ))}
          </ul>
        </div>
      </div>
      <span className="mt-4 flex items-baseline justify-between gap-4">
        <span className="font-display text-xl">{s.name}</span>
        <span className="shrink-0">{priceLabel(s)}</span>
      </span>
      <span className="mt-1 block text-muted">{note ?? s.shortTagline}</span>
    </Link>
  );
}
