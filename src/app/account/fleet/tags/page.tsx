import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { makeTagsAction } from "@/app/account/actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Title } from "@/components/admin/ui";
import { AvorriaWordmark } from "@/components/brand/AvorriaWordmark";
import { PrintButton } from "@/components/dash/PrintButton";
import { fleetArea, spaced } from "@/lib/control/fleet";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Tags" };

export default async function TagsPage({ searchParams }: { searchParams: Promise<{ bike?: string }> }) {
  const [{ fleet }, { bike }] = await Promise.all([fleetArea(), searchParams]);
  const without = fleet.filter((b) => !b.code).length;
  const tagged = fleet.filter((b) => b.code && (!bike || b.savedId === bike));
  const tags = await Promise.all(tagged.map(async (b) => ({ ...b, svg: await QRCode.toString(`${SITE_URL}/scan/${b.code}`, { type: "svg", margin: 0, errorCorrectionLevel: "Q", color: { dark: "#161819", light: "#ffffff" } }) })));
  return (
    <>
      <div className="print:hidden">
        <p className="mb-2"><Link href="/account/fleet" className="text-muted underline underline-offset-4">Fleet</Link></p>
        <Title sub="Print these on weatherproof labels and stick one on each frame, where a rider can reach it with a phone." action={tags.length > 0 && <PrintButton />}>Tags</Title>
        {without > 0 && (
          <Box title={without === 1 ? "One bike has no tag yet" : `${without} bikes have no tag yet`} className="mb-6">
            <ActionForm action={makeTagsAction}><SubmitButton>{without === 1 ? "Make its tag" : "Make their tags"}</SubmitButton></ActionForm>
          </Box>
        )}
        {!fleet.length && <Box><Empty>Add your bikes first, then come back for their tags.</Empty><Link href="/account/bikes" className="btn btn-primary">Add bikes</Link></Box>}
        {bike && <p className="mb-4"><Link href="/account/fleet/tags" className="underline underline-offset-4">Show every tag</Link></p>}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-3 print:gap-2">
        {tags.map((t) => (
          <li key={t.key} className="rounded-card flex break-inside-avoid items-center gap-4 border border-line bg-white p-4 text-[#161819]">
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn on the server for this sheet */}
            <img src={`data:image/svg+xml;utf8,${encodeURIComponent(t.svg)}`} alt={`Tag for ${t.label || t.name}`} className="h-24 w-24 shrink-0" />
            <div className="min-w-0">
              <AvorriaWordmark className="h-3" />
              <p className="mt-2 leading-tight">Something wrong? Scan me</p>
              <p className="mt-2 break-words text-sm leading-tight">{t.label || t.name}</p>
              <p className="mt-1 text-xs tracking-wide">{spaced(t.code!)}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
