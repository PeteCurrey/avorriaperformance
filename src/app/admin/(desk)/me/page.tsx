import type { Metadata } from "next";
import { Title } from "@/components/admin/ui";
import { StaffDetails } from "@/components/dash/StaffDetails";
import { requireStaff } from "@/lib/control/staff";

export const metadata: Metadata = { title: "My details" };

export default async function MyDetailsPage() {
  return (
    <>
      <Title>My details</Title>
      <StaffDetails staff={await requireStaff()} />
    </>
  );
}
