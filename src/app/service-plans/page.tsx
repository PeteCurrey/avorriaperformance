import { permanentRedirect } from "next/navigation";

/** The five separate service plans were folded into Avorria Care. */
export default function ServicePlansPage() {
  permanentRedirect("/memberships");
}
