import type { ReactNode } from "react";
import Image from "next/image";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/layout/Breadcrumbs";
import { photo as findPhoto, type PhotoId } from "@/data/photos";

const HEIGHT = {
  full: "min-h-svh",
  half: "min-h-[68svh] lg:min-h-[64svh]",
  short: "min-h-[44svh]",
};

/**
 * Photo hero for every main page. Pulled up 69px so the photo runs behind the transparent header.
 * `aside` sits beside the title on wide screens, for a price panel or a form.
 */
export function PageHero({
  photo,
  size = "half",
  title,
  intro,
  crumbs,
  position = "object-center",
  aside,
  children,
}: {
  photo: PhotoId | { src: string; alt: string; focus?: string };
  size?: keyof typeof HEIGHT;
  title: ReactNode;
  intro?: ReactNode;
  crumbs?: BreadcrumbItem[];
  position?: string;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const image = typeof photo === "string" ? findPhoto(photo) : photo;
  return (
    <section className={`theme-dark relative -mt-[69px] flex flex-col justify-end overflow-hidden bg-panel ${HEIGHT[size]}`}>
      <div className="hero-photo absolute inset-0">
        <Image src={image.src} alt={image.alt} fill priority sizes="100vw" className={`object-cover ${position}`} style={{ objectPosition: image.focus }} />
      </div>
      <div aria-hidden="true" className="hero-scrim absolute inset-0" />
      {/* On a phone the words cover most of a shorter hero, and sit higher still under a trail or above a panel. */}
      {(aside || crumbs || size === "half") && <div aria-hidden="true" className={`absolute inset-0 lg:hidden ${aside || crumbs ? "bg-[#131516]/55" : "bg-[#131516]/40"}`} />}
      {/* On a wide screen they sit on the left, so the photo stays clear on the right. */}
      <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-2/3 bg-gradient-to-r from-[#131516]/65 to-transparent lg:block" />
      <div className="relative mx-auto w-full max-w-[1360px] px-5 pb-10 pt-32 sm:px-8 lg:px-12 lg:pb-16">
        {crumbs && <Breadcrumbs items={crumbs} />}
        <div className={aside ? "grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16" : ""}>
          <div>
            <h1 className={`hero-line font-display max-w-4xl ${size === "short" ? "text-4xl sm:text-5xl" : "text-[2.5rem] sm:text-6xl xl:text-7xl"}`}>{title}</h1>
            {intro && <p className="hero-line mt-5 max-w-xl text-lg" style={{ animationDelay: "160ms" }}>{intro}</p>}
            {children && <div className="hero-line mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "280ms" }}>{children}</div>}
          </div>
          {aside && <div className="hero-line" style={{ animationDelay: "360ms" }}>{aside}</div>}
        </div>
      </div>
    </section>
  );
}
