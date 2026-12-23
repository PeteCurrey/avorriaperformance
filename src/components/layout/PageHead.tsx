import type { ReactNode } from "react";

export function PageHead({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1360px] px-5 pb-10 pt-14 sm:px-8 lg:px-12 lg:pb-14 lg:pt-20">
      <h1 className="font-display max-w-4xl text-4xl sm:text-6xl">{title}</h1>
      {intro && <p className="mt-5 max-w-xl text-lg text-muted">{intro}</p>}
      {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}
