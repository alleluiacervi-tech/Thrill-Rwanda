import { ArrowRight, Check, CircleCheck, Clock, CreditCard, Download, Hourglass, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { longDate, TRACK, trackPosition, type DateChangeStage } from "@/lib/date-change-rules";
import type { ClientDateChange } from "@/lib/date-changes";
import { formatQuoteMoney } from "@/lib/quote-rules";
import { cn } from "@/lib/utils";
import { ApproveChange, WithdrawChange } from "./date-change-client";
import { DeadlineChip, FlightCard } from "./ticketing-ui";

const STAGE: Record<DateChangeStage, { badge: string; tone: "sun" | "forest" | "neutral" | "clay" | "outline" }> = {
  CHECKING: { badge: "Checking with the airline", tone: "outline" },
  PRICE_READY: { badge: "Price ready", tone: "sun" },
  PRICE_EXPIRED: { badge: "Price expired", tone: "clay" },
  AWAITING_PAYMENT: { badge: "Awaiting payment", tone: "sun" },
  PAID: { badge: "Paid · issuing", tone: "forest" },
  DONE: { badge: "New dates confirmed", tone: "forest" },
  DECLINED: { badge: "Not possible", tone: "neutral" },
  WITHDRAWN: { badge: "Withdrawn", tone: "neutral" },
};

const kigali = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Kigali", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Track({ stage }: { stage: DateChangeStage }) {
  const at = trackPosition(stage);
  if (at < 0) return null;
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Progress of this change">
      {TRACK.map((step, i) => {
        const done = i < at || stage === "DONE";
        const current = i === at && stage !== "DONE";
        return (
          <li key={step.key} aria-current={current ? "step" : undefined} className="min-w-0">
            <span className={cn("block h-1.5 rounded-full", done ? "bg-forest-800" : current ? "bg-sun-500" : "bg-[color-mix(in_oklab,var(--ink)_12%,transparent)]")} />
            <span className={cn("sr-only mt-2 items-start gap-1 text-xs leading-tight sm:not-sr-only sm:flex", done || current ? "font-semibold text-[var(--ink)]" : "text-[var(--ink-muted)]")}>
              {done && <Check className="size-3.5 shrink-0" aria-label="Done" />}{step.label}
            </span>
          </li>
        );
      })}
      <li className="col-span-5 text-sm font-semibold text-[var(--ink)] sm:hidden" aria-hidden>
        {stage === "DONE" ? "All done" : `Step ${at + 1} of ${TRACK.length}: ${TRACK[at]!.label}`}
      </li>
    </ol>
  );
}

function Message({ icon: Icon, tone = "plain", children }: { icon: typeof Clock; tone?: "plain" | "good" | "warn"; children: React.ReactNode }) {
  return (
    <div className={cn("flex gap-3 rounded-xl p-4 text-[15px]",
      tone === "good" ? "bg-forest-100 text-forest-950" : tone === "warn" ? "border border-sun-500 bg-sun-100 text-forest-950" : "bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] text-[var(--ink)]")}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="space-y-1">{children}</div>
    </div>
  );
}

/** One date change as the traveller follows it, from request to new ticket. */
export function DateChangeCard({ reference, change, canApprove, name, phone, phoneHref }: {
  reference: string; change: ClientDateChange; canApprove: boolean; name: string; phone: string; phoneHref: string;
}) {
  const { details: d, quote, stage } = change;
  const money = (n: number) => formatQuoteMoney(n, "RWF");
  const showPrice = quote && ["PRICE_READY", "AWAITING_PAYMENT", "PRICE_EXPIRED", "PAID", "DONE"].includes(stage);
  const canWithdraw = ["CHECKING", "PRICE_READY", "PRICE_EXPIRED", "AWAITING_PAYMENT"].includes(stage);
  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-white" aria-labelledby={`dc-${change.id}`}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] p-4 sm:p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">Date change · request {change.number}</p>
          <h3 id={`dc-${change.id}`} className="mt-1 text-lg font-semibold text-[var(--ink)]">{d.label}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[15px] text-[var(--ink)]">
            <span className={cn(stage === "DONE" && "text-[var(--ink-muted)] line-through")}>{longDate(d.originalDate)}</span>
            <ArrowRight className="size-4 text-[var(--ink-muted)]" aria-label="to" />
            <span className="font-semibold">{longDate(d.newDate)}</span>
          </p>
        </div>
        <Badge tone={STAGE[stage].tone}>{STAGE[stage].badge}</Badge>
      </header>

      <div className="space-y-5 p-4 sm:p-5">
        <Track stage={stage} />

        {stage === "CHECKING" && (
          <Message icon={Hourglass}>
            <p className="font-semibold">We are checking seats and the price with the airline.</p>
            <p className="text-sm text-[var(--ink-muted)]">You will see the full cost here and by email, usually within a few hours. Keep your current flight until a new ticket is issued.</p>
          </Message>
        )}
        {stage === "PRICE_READY" && (
          <Message icon={Clock} tone="warn">
            <p className="font-semibold">The airline has answered. Approve before {kigali(quote!.validUntil)} to keep this price.</p>
            <p className="text-sm">After that the airline can change its price or release the seats.</p>
          </Message>
        )}
        {stage === "AWAITING_PAYMENT" && (
          <Message icon={CreditCard} tone="warn">
            <p className="font-semibold">You approved this change. Pay before {kigali(quote!.validUntil)} to keep the price.</p>
            {change.payPath && <a href={change.payPath} className={cn(buttonVariants({ variant: "accent" }), "mt-2 h-auto min-h-11 whitespace-normal py-2")}>Continue to payment<ArrowRight className="size-4" aria-hidden /></a>}
          </Message>
        )}
        {stage === "PRICE_EXPIRED" && (
          <Message icon={Clock}>
            <p className="font-semibold">This price expired on {kigali(quote!.validUntil)}.</p>
            <p className="text-sm">We will check again with the airline and send a new price. To speed things up, call us on <a href={phoneHref} className="underline">{phone}</a>.</p>
          </Message>
        )}
        {stage === "PAID" && (
          <Message icon={CircleCheck} tone="good">
            <p className="font-semibold">Payment received. We are asking the airline to issue your new ticket.</p>
            <p className="text-sm">You will get the updated itinerary here and by email. Until then, your current ticket is still valid.</p>
          </Message>
        )}
        {stage === "DONE" && (
          <Message icon={CircleCheck} tone="good">
            <p className="font-semibold">Your new dates are confirmed and your ticket is reissued.</p>
            <a href={`/account/enquiries/${reference}/trip/itinerary`} className={cn(buttonVariants({ variant: "primary", size: "sm" }), "mt-2 h-auto min-h-9 whitespace-normal py-2")}><Download className="size-4" aria-hidden />Download the updated itinerary</a>
          </Message>
        )}
        {stage === "DECLINED" && (
          <Message icon={XCircle}>
            <p className="font-semibold">This change could not be made.</p>
            {change.resolution && <p>{change.resolution}</p>}
            <p className="text-sm text-[var(--ink-muted)]">Your current ticket and dates stay as they are. Call us on <a href={phoneHref} className="underline">{phone}</a> to look at other options.</p>
          </Message>
        )}
        {stage === "WITHDRAWN" && <p className="text-sm text-[var(--ink-muted)]">You withdrew this request. Your dates stay as they were.</p>}

        {showPrice && (
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[var(--ink)]">{stage === "DONE" ? "Your new flights" : "The new flights offered"}</p>
              {quote!.segments.map((s, i) => <FlightCard key={i} segment={s} />)}
              {quote!.note && <p className="rounded-xl bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] p-3 text-sm text-[var(--ink)]"><strong>From the desk: </strong>{quote!.note}</p>}
            </div>
            <div className="space-y-4 self-start rounded-2xl border border-[var(--line)] bg-[var(--paper-raised)] p-4 sm:p-5">
              <p className="text-sm font-semibold text-[var(--ink)]">Cost of the change</p>
              <dl className="space-y-2 text-[15px]">
                {quote!.lines.map((l) => (
                  <div key={l.kind} className="flex justify-between gap-3"><dt className="text-[var(--ink-muted)]">{l.label}</dt><dd className="tabular-nums text-[var(--ink)]">{money(l.amountMinor)}</dd></div>
                ))}
                <div className="flex justify-between gap-3 border-t border-[var(--line-strong)] pt-3 text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(quote!.totalMinor)}</dd></div>
              </dl>
              {["PRICE_READY", "AWAITING_PAYMENT"].includes(stage) && <p className="text-sm text-[var(--ink-muted)]">Price held <DeadlineChip deadline={new Date(quote!.validUntil)} /></p>}
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">Airline fees and fare differences are set by the airline and are not refundable once the new ticket is issued.</p>
            </div>
          </div>
        )}

        {stage === "PRICE_READY" && (canApprove
          ? <ApproveChange reference={reference} requestId={change.id} round={quote!.round} total={quote!.totalMinor ? money(quote!.totalMinor) : ""} validUntil={kigali(quote!.validUntil)} name={name} />
          : <p className="text-sm text-[var(--ink-muted)]">The person who booked this trip approves prices. Ask them, or call us on <a href={phoneHref} className="underline">{phone}</a>.</p>)}

        <dl className="grid gap-x-6 gap-y-1 text-sm text-[var(--ink-muted)] sm:grid-cols-2">
          <div>Flexibility: <span className="text-[var(--ink)]">{{ EXACT: "Only this date", ONE_DAY: "A day either side", THREE_DAYS: "Up to three days either side" }[d.flexibility]}</span></div>
          {d.note && <div>Your note: <span className="text-[var(--ink)]">{d.note}</span></div>}
        </dl>
        {canWithdraw && <WithdrawChange reference={reference} requestId={change.id} />}
      </div>
    </article>
  );
}
