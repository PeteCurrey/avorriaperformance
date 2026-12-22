"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ensureGsap } from "@/components/motion/MotionPrimitives";

export interface WorkshopStage {
  index: string;
  title: string;
  spec: string;
  detail: string;
  imageSrc: string;
  imageAlt: string;
}

export function PinnedWorkshopSequence({ stages }: { stages: WorkshopStage[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    ensureGsap();
    const container = containerRef.current;
    if (!container) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const triggers: ScrollTrigger[] = [];
      const panels = container.querySelectorAll<HTMLElement>("[data-stage-panel]");

      panels.forEach((panel, idx) => {
        const st = ScrollTrigger.create({
          trigger: panel,
          start: "top center",
          end: "bottom center",
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        });
        triggers.push(st);
      });

      return () => {
        triggers.forEach((t) => t.kill());
      };
    });

    return () => mm.revert();
  }, [stages.length]);

  const activeStage = stages[activeIndex] ?? stages[0];

  return (
    <div ref={containerRef} className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
      {/* Left: Scroll-driven stage narrative */}
      <div className="lg:col-span-5 space-y-6 lg:space-y-0">
        {stages.map((stage, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={stage.index}
              data-stage-panel
              onClick={() => setActiveIndex(idx)}
              className={`cursor-pointer border-l-2 pl-6 py-8 lg:py-16 transition-colors duration-300 ${
                isActive ? "border-[#89917A]" : "border-[#3A3E40] opacity-70 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <span className="mono-label text-[#89917A]">{stage.index}</span>
                <span className="mono-label text-[#A7AAA5]">· {stage.spec}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-light text-[#F4F4F0] mb-3">
                {stage.title}
              </h3>
              <p className="text-sm sm:text-base text-[#A7AAA5] leading-relaxed">{stage.detail}</p>

              {/* Mobile inline image */}
              <div className="mt-5 relative aspect-[4/3] w-full overflow-hidden border border-[#3A3E40] lg:hidden">
                <Image
                  src={stage.imageSrc}
                  alt={stage.imageAlt}
                  fill
                  sizes="100vw"
                  className="object-cover"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Right: Pinned/Sticky visual frame on desktop */}
      <div className="hidden lg:block lg:col-span-7">
        <div className="sticky top-28 space-y-4">
          <div className="relative aspect-[16/10] w-full overflow-hidden border border-[#3A3E40] bg-[#161819]">
            {stages.map((stage, idx) => (
              <div
                key={stage.index}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  idx === activeIndex ? "opacity-100 z-10" : "opacity-0 z-0"
                }`}
              >
                <Image
                  src={stage.imageSrc}
                  alt={stage.imageAlt}
                  fill
                  sizes="58vw"
                  className="object-cover"
                />
              </div>
            ))}
            <div aria-hidden="true" className="absolute inset-0 editorial-scrim z-20" />
            <div className="absolute bottom-6 left-7 right-7 z-30 flex items-end justify-between gap-4">
              <div>
                <p className="mono-label text-[#89917A]">
                  {activeStage.index} / {activeStage.spec}
                </p>
                <p className="text-xl font-light text-[#F4F4F0] mt-1">{activeStage.title}</p>
              </div>
              <div className="flex gap-1.5">
                {stages.map((s, idx) => (
                  <button
                    key={s.index}
                    type="button"
                    aria-label={`View stage ${s.index}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-1.5 transition-all duration-300 ${
                      idx === activeIndex ? "w-8 bg-[#89917A]" : "w-3 bg-[#F4F4F0]/30"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
