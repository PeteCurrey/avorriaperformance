import Image from "next/image";
import Link from "next/link";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="theme-dark relative flex flex-1 items-center overflow-hidden bg-panel">
      <Image src="/images/avorria-workshop-sunrise.jpg" alt="" fill priority sizes="100vw" className="object-cover object-[70%_50%]" />
      <div aria-hidden="true" className="absolute inset-0 bg-panel/70" />
      <div className="relative mx-auto w-full max-w-[1360px] px-5 py-12 sm:px-8 lg:px-12">
        <div className="rounded-card w-full max-w-md border border-line bg-panel p-6 sm:p-8">
          <Link href="/" aria-label="Avorria Performance home"><AvorriaWordmark className="h-5" /></Link>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </main>
  );
}
