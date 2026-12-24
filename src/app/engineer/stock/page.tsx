import type { Metadata } from "next";
import { Box, Empty, Title } from "@/components/admin/ui";
import { StockRow } from "@/components/dash/StockList";
import { requireEngineer } from "@/lib/control/engineer";
import { isLow, listStock } from "@/lib/control/field";

export const metadata: Metadata = { title: "Stock" };

export default async function EngineerStockPage() {
  await requireEngineer();
  const items = await listStock();
  const sorted = [...items.filter((i) => isLow(i.data)), ...items.filter((i) => !isLow(i.data))];
  return (
    <>
      <Title sub="Approved parts you quote from this list come off when you finish the visit. Count anything else here.">Stock on the van</Title>
      <Box>{sorted.length ? <ul>{sorted.map((i) => <StockRow key={i.id} item={i} />)}</ul> : <Empty>The office hasn't added any stock yet.</Empty>}</Box>
    </>
  );
}
