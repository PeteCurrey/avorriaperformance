import QRCode from "qrcode";
import { SITE_URL } from "@/lib/site";

/** An example tag beside what the rider sees. The code only opens the fleets page. */
export async function TagDemo() {
  const svg = await QRCode.toString(`${SITE_URL}/fleet-maintenance`, { type: "svg", margin: 0, color: { dark: "#161819", light: "#ffffff" } });
  return (
    <figure className="grid gap-5 sm:grid-cols-2">
      <div className="rounded-card self-center border border-line bg-white p-6 text-center text-[#161819]">
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn on the server */}
        <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt="" className="mx-auto h-36 w-36" />
        <p className="mt-4 text-lg">Something wrong? Scan me</p>
        <p className="mt-1">Pool bike 4</p>
      </div>
      <div className="rounded-card border border-line bg-page p-6">
        <p className="font-display text-2xl">Pool bike 4</p>
        <p className="mt-4 text-muted">What's wrong?</p>
        <p className="rounded-card mt-1 border border-accent bg-panel px-3 py-2">Brakes</p>
        <p className="mt-4 text-muted">Can it be ridden?</p>
        <p className="rounded-card mt-1 border border-accent bg-panel px-3 py-2">No, don't ride it</p>
        <p className="mt-4 text-muted">Photo added</p>
        <p className="rounded-card mt-4 bg-[#f1d3cb] px-3 py-2 text-[#5b1d0e]">Now off the road</p>
      </div>
      <figcaption className="text-sm text-muted sm:col-span-2">An example of a tag and what the rider fills in.</figcaption>
    </figure>
  );
}
