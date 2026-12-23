import { notFound } from "next/navigation";

/** Sends every unknown address to the site's own "not found" page, with its header and footer. */
export default function Missing() {
  notFound();
}
