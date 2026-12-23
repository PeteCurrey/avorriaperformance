import { redirect } from "next/navigation";

export default function AccountSubrouteRedirect({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  void params;
  redirect("/account");
}
