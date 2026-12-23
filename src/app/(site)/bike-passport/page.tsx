import { permanentRedirect } from "next/navigation";

export default function BikePassportRedirectPage() {
  permanentRedirect("/passport");
}
