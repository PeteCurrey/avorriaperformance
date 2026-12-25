import { Minus, Plus } from "lucide-react";
import { countStockAction } from "@/app/admin/(desk)/actions";
import { ActionForm } from "@/components/admin/ActionForm";
import { formatGBP } from "@/data/services";
import { isLow, type StockItem } from "@/lib/control/field";
import type { Row } from "@/lib/control/store";

export function StockRow({ item, children }: { item: Row<StockItem>; children?: React.ReactNode }) {
  const { name, code, pence, quantity, shelf } = item.data;
  return (
    <li className="border-t border-line py-3">
      <div className="flex items-center justify-between gap-4">
        <span>{name}<span className="block text-sm text-muted">{[code, shelf ? `${formatGBP(pence)}, in the van shop` : `${formatGBP(pence)} fitted`].filter(Boolean).join(" · ")}</span></span>
        <div className="flex items-center gap-2">
          {isLow(item.data) && <span className="rounded-card bg-[#f1d3cb] px-2.5 py-0.5 text-sm text-[#5b1d0e]">{quantity ? "Low" : "None left"}</span>}
          <ActionForm action={countStockAction.bind(null, item.id)} className="flex items-center">
            <button type="submit" name="by" value="-1" aria-label={`One ${name} used`} className="grid h-11 w-11 place-items-center border border-line hover:border-accent"><Minus className="h-4 w-4" /></button>
            <span className="w-12 text-center text-lg tabular-nums">{quantity}</span>
            <button type="submit" name="by" value="1" aria-label={`One ${name} added`} className="grid h-11 w-11 place-items-center border border-line hover:border-accent"><Plus className="h-4 w-4" /></button>
          </ActionForm>
        </div>
      </div>
      {children}
    </li>
  );
}
