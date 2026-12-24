import { redirect } from "next/navigation";

export default function Page() {
  redirect("/login?as=client&new=1");
}
