import { paymentSchedule } from "@/lib/deposit";
import { formatMoney } from "@/lib/utils";

/**
 * The payment plan, laid out: the deposit to book, then each part of the
 * balance with its due date. Shown at checkout and on the booking page when a
 * booking is paid in parts, so the client knows every amount and date before
 * paying the first.
 */
export function PaymentPlan({
  totalMinor,
  percent,
  currency,
  instalments,
  startDate,
  bookedOn,
  paidMinor = 0,
}: {
  totalMinor: number;
  percent: number;
  currency: string;
  instalments: number;
  /** First day of travel, YYYY-MM-DD. */
  startDate: string;
  /** When the booking was made, YYYY-MM-DD: the plan is laid out from then. */
  bookedOn: string;
  paidMinor?: number;
}) {
  if (instalments < 2) return null;
  const plan = paymentSchedule({ totalMinor, percent, currency, instalments, startDate, today: bookedOn });
  // What will have been paid once each line is paid, to strike through the ones already done.
  const cumulative = plan.map((_, i) => plan.slice(0, i + 1).reduce((sum, p) => sum + p.amountMinor, 0));
  return (
    <div className="mt-5 rounded-[var(--radius-inset)] border border-forest-300 bg-forest-100/60 p-4">
      <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-forest-800">Pay in parts</p>
      <ol className="mt-2 divide-y divide-forest-200 text-sm">
        {plan.map((p, i) => {
          const done = paidMinor >= (cumulative.at(i) ?? Infinity);
          return (
            <li key={p.label} className="tnum flex items-center justify-between gap-3 py-2">
              <span className={done ? "text-forest-700 line-through decoration-forest-400" : "text-forest-950"}>
                {p.label}
                <span className="ml-1.5 text-xs text-forest-700">
                  {p.due
                    ? `by ${new Date(`${p.due}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`
                    : "now"}
                </span>
              </span>
              <span className="font-semibold text-forest-950">{formatMoney(p.amountMinor, currency)}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-2xs leading-relaxed text-forest-800">
        Pay each part by mobile money or card from your booking page. We remind you a few days before each date.
      </p>
    </div>
  );
}
