import { redirect } from "next/navigation";

/** Technicians now work from the same place as the rest of the team. */
export default function EngineerPage() {
  redirect("/admin");
}
