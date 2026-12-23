import { Check } from "lucide-react";
import { CARE_VISITS, MEMBERSHIP_PLANS } from "@/data/memberships";
import { formatGBP } from "@/data/services";

/** Both paid plans as a worked sum, so the saving is visible rather than claimed. */
export function CarePlans() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {(["avorria-plus", "avorria-performance"] as const).map((id) => {
        const plan = MEMBERSHIP_PLANS.find((p) => p.id === id)!;
        const visits = CARE_VISITS[id];
        const separately = visits.reduce((sum, v) => sum + v.pence, 0);
        const yearly = plan.monthlyPricePence * 12;
        return (
          <section key={id} aria-labelledby={`plan-${id}`} className="rounded-card flex flex-col border border-line bg-raised p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 id={`plan-${id}`} className="font-display text-2xl">
                  {plan.name}
                </h3>
                <p className="mt-1 text-muted">{plan.tagline}</p>
              </div>
              <p className="sm:text-right">
                <span className="font-display text-4xl">{formatGBP(plan.monthlyPricePence)}</span>
                <span className="block text-sm text-muted">a month per bike</span>
                <span className="block text-sm text-muted">12-month term</span>
              </p>
            </div>

            <table className="mt-6 w-full text-[15px]">
              <caption className="mono-label pb-2 text-left">Included every year</caption>
              <tbody>
                {visits.map((v) => (
                  <tr key={v.label} className="border-t border-line">
                    <th scope="row" className="py-2.5 pr-4 text-left font-normal">{v.label}</th>
                    <td className="font-mono py-2.5 text-right">{formatGBP(v.pence)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-ink text-muted">
                  <th scope="row" className="py-2.5 pr-4 text-left font-normal">Booked separately</th>
                  <td className="font-mono py-2.5 text-right">{formatGBP(separately)}</td>
                </tr>
                <tr className="font-semibold">
                  <th scope="row" className="pr-4 text-left">With {plan.name}</th>
                  <td className="font-mono text-right">{formatGBP(yearly)}</td>
                </tr>
              </tfoot>
            </table>

            <ul className="mt-6 space-y-2 text-[15px]">
              {plan.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
