import type { Metadata } from "next";
import { Title } from "@/components/admin/ui";
import { StaffDetails } from "@/components/dash/StaffDetails";
import { requireEngineer } from "@/lib/control/engineer";

export const metadata: Metadata = { title: "My details" };

export default async function EngineerDetailsPage() {
  return (
    <>
      <Title>My details</Title>
      <StaffDetails staff={await requireEngineer()} />
    </>
  );
}
