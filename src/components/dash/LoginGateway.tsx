"use client";

import { ArrowRight, Eye, EyeOff, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clientLinkAction, clientSignInAction, staffSignInAction } from "@/app/login/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { photo, type PhotoId } from "@/data/photos";

export type Area = "client" | "engineer" | "admin";

const CARDS: Array<{ area: Area; title: string; about: string; cta: string; photo: PhotoId; focus: string; panel: string }> = [
  { area: "client", title: "Client", about: "Your visits, bikes, payments and messages.", cta: "Continue as a client", photo: "roadRider", focus: "60% 50%", panel: "See your visits, approve parts and book the next one." },
  { area: "engineer", title: "Engineer", about: "Today's run, job sheets, stock and the van.", cta: "Continue as an engineer", photo: "wheelMechanic", focus: "42% 50%", panel: "Your run for today, and everything for each job." },
  { area: "admin", title: "Admin", about: "The diary, customers, website and team.", cta: "Continue to admin", photo: "vanMoorland", focus: "26% 50%", panel: "Run the business: visits, people, prices and the site." },
];

function PasswordField() {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div>
      <label htmlFor="password" className="mono-label">Password</label>
      <div className="relative mt-2">
        <input id="password" name="password" type={shown ? "text" : "password"} required autoComplete="current-password" className="field pr-12" />
        <button type="button" onClick={() => setShown((v) => !v)} aria-label={shown ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted hover:text-ink">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const EmailField = () => (
  <div><label htmlFor="email" className="mono-label">Email</label><input id="email" name="email" type="email" required autoFocus autoComplete="username" className="field mt-2" /></div>
);

function Panel({ area, creating, setup, demo, onClose }: { area: Area; creating: boolean; setup: boolean; demo: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [link, setLink] = useState(creating);
  const card = CARDS.find((c) => c.area === area)!;
  useEffect(() => {
    // The browser's own dialog keeps focus inside, closes on Escape and returns focus to the card.
    const el = ref.current;
    if (el && !el.open) {
      el.showModal();
      el.querySelector<HTMLInputElement>("#email")?.focus();
    }
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      aria-labelledby="login-title"
      className="login-panel theme-dark rounded-card m-auto w-[calc(100%-2rem)] max-w-[440px] border border-line bg-panel p-0"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="login-title" className="font-display text-3xl">{link ? "Open an account or reset your password" : `${card.title} sign in`}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center text-muted hover:text-ink"><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
        <p className="mt-2 text-muted">{link ? "Enter your email and we'll send a link. Use the address you book with, so your visits are there when you sign in." : card.panel}</p>

        {link ? (
          <ActionForm key="link" action={clientLinkAction} className="mt-6 space-y-5" showLink>
            <EmailField />
            <SubmitButton>Send me a link</SubmitButton>
          </ActionForm>
        ) : (
          <ActionForm key="sign-in" action={area === "client" ? clientSignInAction : staffSignInAction.bind(null, area)} className="mt-6 space-y-5">
            <EmailField />
            <PasswordField />
            <SubmitButton>Sign in</SubmitButton>
          </ActionForm>
        )}

        <div className="mt-6 space-y-2 border-t border-line pt-4 text-[15px] text-muted">
          {area === "client" ? (
            <button type="button" onClick={() => setLink((v) => !v)} className="min-h-11 text-left text-ink underline underline-offset-4">
              {link ? "I have a password" : "New here, or forgotten your password?"}
            </button>
          ) : (
            <p>Forgotten your password? Ask an owner to send you a new link.</p>
          )}
          {setup && <p>No one has an account yet. <Link href="/admin/setup" className="text-ink underline underline-offset-4">Set up the owner</Link></p>}
          {demo && <p>On this computer you can try {area === "client" ? "client" : area === "engineer" ? "technician" : "owner"}@demo.test. The password is in src/lib/control/staff.ts.</p>}
        </div>
      </div>
    </dialog>
  );
}

/** Three full-height photos, one for each kind of login. */
export function LoginGateway({ initial, creating, setup, demo }: { initial?: Area; creating: boolean; setup: boolean; demo: boolean }) {
  const [area, setArea] = useState<Area | null>(initial ?? null);
  return (
    <div className="theme-dark relative min-h-svh bg-panel">
      <header className="absolute inset-x-0 top-0 z-10 flex h-[68px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Avorria Performance home"><AvorriaWordmark className="h-[18px] sm:h-5" /></Link>
        <Link href="/" className="btn btn-outline min-h-11 px-4 text-[15px]">Back to the website</Link>
      </header>
      <main id="main" className="grid min-h-svh lg:grid-cols-3">
        <h1 className="sr-only">Sign in</h1>
        {CARDS.map((card, i) => {
          const { src } = photo(card.photo);
          return (
            <button
              key={card.area}
              type="button"
              onClick={() => setArea(card.area)}
              className="login-card group relative flex min-h-[34svh] flex-col justify-end overflow-hidden text-left focus-visible:outline-offset-[-6px] lg:min-h-svh lg:border-l lg:border-line lg:first-of-type:border-l-0"
            >
              <Image src={src} alt="" fill priority sizes="(max-width: 1023px) 100vw, 1400px" style={{ objectPosition: card.focus }} className="object-cover" />
              <span aria-hidden="true" className="login-scrim absolute inset-0" />
              <span className="hero-line relative block px-5 pb-8 pt-24 sm:px-8 lg:px-10 lg:pb-16 xl:px-12" style={{ animationDelay: `${120 + i * 110}ms` }}>
                <span className="font-display block text-4xl sm:text-5xl xl:text-6xl">{card.title}</span>
                <span className="mt-3 block max-w-[17rem] text-lg text-ink/85">{card.about}</span>
                <span className="mt-6 inline-flex items-center gap-3 border-b border-livery pb-1 transition-colors group-hover:border-accent group-hover:text-accent">
                  {card.cta} <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
                </span>
              </span>
            </button>
          );
        })}
      </main>
      {area && <Panel key={area} area={area} creating={creating && area === "client"} setup={setup} demo={demo} onClose={() => setArea(null)} />}
    </div>
  );
}
