import type { Metadata } from "next";
import { connectReaderAction, disconnectReaderAction } from "@/app/admin/(desk)/reader-actions";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Box, Empty, Labelled, Title } from "@/components/admin/ui";
import { hasReaderBase, listReaders } from "@/lib/control/reader";
import { requireStaff } from "@/lib/control/staff";
import { isStripeConfigured } from "@/lib/stripe";

export const metadata: Metadata = { title: "Card readers" };

export default async function ReadersPage() {
  await requireStaff("site");
  const [readers, based] = await Promise.all([listReaders(), hasReaderBase()]);
  return (
    <>
      <Title sub="Take cards in person. Finish a visit, press Take by card, and the price appears on the reader.">Card readers</Title>
      {!isStripeConfigured() ? <p className="border-l-4 border-livery pl-3">Card payments aren't switched on yet. Settings shows what's missing.</p> : (
        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Box title="Your readers" className="self-start">
            {readers.length ? (
              <ul>{readers.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 border-t border-line py-4 first:border-0 first:pt-0">
                  <span>{r.label}</span>
                  <ActionForm action={disconnectReaderAction.bind(null, r.id)} confirm={`Remove ${r.label}? You'd need a new code to connect it again.`}><SubmitButton kind="outline">Remove</SubmitButton></ActionForm>
                </li>
              ))}</ul>
            ) : <Empty>None yet.</Empty>}
          </Box>
          <Box title="Connect a reader" className="self-start">
            <p className="mb-4 text-muted">On the reader, open its settings and ask for a pairing code. It shows a few words. It has to be a Stripe reader with its own screen and internet, such as the S710.</p>
            <ActionForm action={connectReaderAction} reset className="grid gap-4">
              <Labelled id="label" label="Name, such as Van 1"><input id="label" name="label" required maxLength={60} className="field" /></Labelled>
              <Labelled id="code" label="Code on the reader"><input id="code" name="code" required maxLength={80} autoComplete="off" spellCheck={false} className="field" /></Labelled>
              {!based && <>
                <p className="text-muted">Where the van's based. Stripe asks for this once.</p>
                <Labelled id="line1" label="Address"><input id="line1" name="line1" required maxLength={100} className="field" /></Labelled>
                <Labelled id="city" label="Town or city"><input id="city" name="city" required maxLength={100} className="field" /></Labelled>
                <Labelled id="postcode" label="Postcode"><input id="postcode" name="postcode" required maxLength={10} className="field" /></Labelled>
              </>}
              <div><SubmitButton>Connect it</SubmitButton></div>
            </ActionForm>
          </Box>
        </div>
      )}
    </>
  );
}
