import Link from "next/link";
import { PageHero } from "@/components/layout/PageHero";

export default function NotFound() {
  return (
    <PageHero photo="trailRider" size="full" title="That trail doesn't go anywhere" intro="The page has moved, or the link was wrong.">
      <Link href="/" className="btn btn-primary">Back to the start</Link>
      <Link href="/services" className="btn btn-outline">Services and prices</Link>
    </PageHero>
  );
}
