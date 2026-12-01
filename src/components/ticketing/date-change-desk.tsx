"use client";
import { useActionState, useMemo, useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import {
  deskCompleteDateChange, deskDeclineDateChange, deskMarkAsked, deskQuoteDateChange, type DateChangeState,
} from "@/app/actions/date-changes";
import { useFlashAction } from "@/components/dashboard/flash";
import { Button } from "@/components/ui/button";
import { priceChange, type ChangeRate, type SupplierCurrency } from "@/lib/date-change-rules";
import { formatQuoteMoney } from "@/lib/quote-rules";
import { cn } from "@/lib/utils";
import { SegmentRows, type SegmentDraft } from "./ticketing-forms";

const idle: DateChangeState = { status: "idle" };
const input = "mt-1 w-full rounded-lg border border-[var(--line-strong)] bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1";
const small = "text-xs font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)]";
const Field = ({ name, hint, children }: { name: string; hint?: string; children: React.ReactNode }) => (
  <label className="block"><span className={small}>{name}</span>{children}{hint && <span className="mt-1 block text-xs text-[var(--ink-muted)]">{hint}</span>}</label>
);
/* Kigali is UTC+2 all year, so a typed local time maps to a fixed offset. */
const kigaliToIso = (value: string) => (value ? new Date(`${value}:00+02:00`).toISOString() : "");

function Problem({ state }: { state: DateChangeState }) {
  if (state.status !== "error" || !state.message) return null;
  return <p role="alert" className="rounded-lg border border-[#9b2c1f] bg-[#fdf0ee] px-3 py-2 text-sm text-[#7d2217]">{state.message}</p>;
}
const Hidden = ({ fields }: { fields: Record<string, string | number> }) => <>{Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</>;

type Head = { reference: string; version: number; requestId: string };

/* ------------------------------------------------------------------ 1. ask the supplier */

export function SupplierRequest({ head, subject, body, askedAt, supplierCase }: { head: Head; subject: string; body: string; askedAt: string | null; supplierCase: string }) {
  const [copied, setCopied] = useState(false);
  const [state, action, pending] = useActionState(useFlashAction(deskMarkAsked), idle);
  const copy = async () => {
    await navigator.clipboard.writeText(`${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--ink-muted)]">FX-Port has no exchange API. Send this from the booking&apos;s <strong>Request support</strong> button in the FX-Port dashboard, or by email. It asks for a price only.</p>
      <div className="rounded-xl border border-[var(--line)] bg-white">
        <p className="border-b border-[var(--line)] px-3 py-2 text-sm font-semibold">{subject}</p>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap px-3 py-2 font-sans text-sm leading-relaxed">{body}</pre>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="quiet" size="sm" onClick={copy}>{copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}{copied ? "Copied" : "Copy request"}</Button>
        <a className="inline-flex items-center gap-1.5 text-sm font-medium underline" href={`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}><Mail className="size-4" aria-hidden />Open in email</a>
      </div>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <Hidden fields={head} />
        <Field name="Supplier case number (optional)"><input name="supplierCase" defaultValue={supplierCase} maxLength={80} className={input} /></Field>
        <Button type="submit" size="sm" variant={askedAt ? "quiet" : "primary"} disabled={pending}>{pending ? "Saving…" : askedAt ? "Update" : "Mark as sent"}</Button>
        {askedAt && <span className="text-sm text-[var(--ink-muted)]">Sent {new Date(askedAt).toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "short" })}</span>}
      </form>
      <Problem state={state} />
    </div>
  );
}

/* ------------------------------------------------------------------ 2. send the price */

function minor(value: string, currency: string) {
  const decimals = currency === "RWF" ? 0 : 2;
  if (!value.trim()) return 0;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 10 ** decimals) : NaN;
}

export function QuoteForm({ head, initialSegments, defaultServiceFee, defaultValidUntil, rate, replacing }: {
  head: Head; initialSegments: SegmentDraft[]; defaultServiceFee: number; defaultValidUntil: string; rate: ChangeRate | null; replacing: boolean;
}) {
  const [state, action, pending] = useActionState(useFlashAction(deskQuoteDateChange), idle);
  const [currency, setCurrency] = useState<SupplierCurrency>("USD");
  const [fee, setFee] = useState("");
  const [diff, setDiff] = useState("");
  const [service, setService] = useState(String(defaultServiceFee));
  const [validUntil, setValidUntil] = useState(defaultValidUntil);
  const [segments, setSegments] = useState(initialSegments);
  const preview = useMemo(() => {
    const changeFeeMinor = minor(fee, currency), fareDifferenceMinor = minor(diff, currency), serviceFeeRwf = minor(service, "RWF");
    if ([changeFeeMinor, fareDifferenceMinor, serviceFeeRwf].some(Number.isNaN)) return { error: "Check the amounts." };
    try { return priceChange({ supplierCurrency: currency, changeFeeMinor, fareDifferenceMinor, serviceFeeRwf, rate }); } catch (error) { return { error: (error as Error).message }; }
  }, [fee, diff, service, currency, rate]);
  return (
    <form action={action} className="space-y-5">
      <Hidden fields={head} />
      <input type="hidden" name="segments" value={JSON.stringify(segments)} />
      <input type="hidden" name="validUntil" value={kigaliToIso(validUntil)} />
      {replacing && <p className="rounded-lg bg-sun-100 px-3 py-2 text-sm text-forest-950">Sending a new price replaces the current one. If the client approved it but has not paid, their payment link stops working.</p>}
      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <div className="grid gap-3 sm:grid-cols-2">
          <fieldset className="sm:col-span-2">
            <legend className={small}>Supplier quoted in</legend>
            <div className="mt-1 flex gap-2">
              {(["USD", "RWF"] as const).map((c) => (
                <label key={c} className={cn("cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium", currency === c ? "border-forest-800 bg-forest-800 text-bone-50" : "border-[var(--line-strong)] bg-white")}>
                  <input type="radio" name="supplierCurrency" value={c} checked={currency === c} onChange={() => setCurrency(c)} className="sr-only" />{c === "USD" ? "US dollars" : "Rwandan francs"}
                </label>
              ))}
            </div>
          </fieldset>
          <Field name={`Airline change fee (${currency})`} hint="For all travellers on this change."><input name="changeFee" inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="0" className={input} /></Field>
          <Field name={`Fare difference (${currency})`} hint="Zero if the same fare class is open."><input name="fareDifference" inputMode="decimal" value={diff} onChange={(e) => setDiff(e.target.value)} placeholder="0" className={input} /></Field>
          <Field name="Our service fee (RWF)"><input name="serviceFee" inputMode="numeric" value={service} onChange={(e) => setService(e.target.value)} className={input} /></Field>
          <Field name="Price holds until (Kigali)" hint="Use the supplier's own deadline, or sooner."><input type="datetime-local" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} required className={input} /></Field>
          <div className="sm:col-span-2"><Field name="Note for the client (optional)"><input name="note" maxLength={1000} className={input} placeholder="Evening flight on the date you asked for, same cabin." /></Field></div>
        </div>
        <div className="self-start rounded-xl border border-[var(--line-strong)] bg-white p-4">
          <p className={small}>The client pays</p>
          {"error" in preview ? <p className="mt-2 text-sm text-[#7d2217]">{preview.error}</p> : (
            <dl className="mt-2 space-y-1.5 text-sm">
              {preview.lines.map((l) => <div key={l.kind} className="flex justify-between gap-2"><dt className="text-[var(--ink-muted)]">{l.label}</dt><dd className="tabular-nums">{formatQuoteMoney(l.amountMinor, "RWF")}</dd></div>)}
              <div className="flex justify-between gap-2 border-t border-[var(--line)] pt-2 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatQuoteMoney(preview.totalMinor, "RWF")}</dd></div>
            </dl>
          )}
          <p className="mt-3 text-xs text-[var(--ink-muted)]">{currency === "USD" ? (rate ? `Dollars at ${rate.usdRwf} RWF plus ${rate.bufferPercent}% buffer, rounded up to 100 francs.` : "No current dollar rate. Set it in Admin → Flight fares, or price in francs.") : "Francs are charged as entered."}</p>
        </div>
      </div>
      <div>
        <p className={cn(small, "mb-2")}>New flights offered by the supplier</p>
        <SegmentRows segments={segments} onChange={setSegments} />
      </div>
      <Problem state={state} />
      <Button type="submit" variant="accent" disabled={pending || "error" in preview}>{pending ? "Sending…" : "Send the price to the client"}</Button>
    </form>
  );
}

/* ------------------------------------------------------------------ 3. complete */

export function CompleteForm({ head, travellers, initialSegments }: { head: Head; travellers: { id: string; name: string; ticket: string | null }[]; initialSegments: SegmentDraft[] }) {
  const [state, action, pending] = useActionState(useFlashAction(deskCompleteDateChange), idle);
  const [keep, setKeep] = useState(false);
  const [numbers, setNumbers] = useState<Record<string, string>>({});
  const [segments, setSegments] = useState(initialSegments);
  const tickets = keep ? [] : travellers.map((t) => ({ passengerId: t.id, ticketNumber: numbers[t.id] ?? "" }));
  return (
    <form action={action} className="space-y-5">
      <Hidden fields={head} />
      <input type="hidden" name="segments" value={JSON.stringify(segments)} />
      <input type="hidden" name="tickets" value={JSON.stringify(tickets)} />
      <Field name="What did the supplier confirm, and where?">
        <textarea name="evidence" rows={2} required minLength={10} maxLength={1000} className={input} placeholder="FX-Port case 881: exchange done, new e-tickets on the booking page, 14:05." />
      </Field>
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="keepTickets" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="size-4 accent-forest-800" />The airline kept the same ticket numbers (revalidated)</label>
        {!keep && travellers.map((t) => (
          <label key={t.id} className="grid items-center gap-2 sm:grid-cols-[1fr_16rem]">
            <span className="text-sm"><span className="font-medium">{t.name}</span>{t.ticket && <span className="text-[var(--ink-muted)]"> · was {t.ticket}</span>}</span>
            <input className={cn(input, "mt-0 tabular-nums")} inputMode="numeric" placeholder="New 13-digit ticket" value={numbers[t.id] ?? ""} onChange={(e) => setNumbers({ ...numbers, [t.id]: e.target.value })} required />
          </label>
        ))}
      </div>
      <div>
        <p className={cn(small, "mb-2")}>Final flights as ticketed</p>
        <SegmentRows segments={segments} onChange={setSegments} />
      </div>
      <Problem state={state} />
      <Button type="submit" variant="accent" disabled={pending}>{pending ? "Completing…" : "Complete and send the new itinerary"}</Button>
    </form>
  );
}

/* ------------------------------------------------------------------ decline */

export function DeclineForm({ head, paid }: { head: Head; paid: boolean }) {
  const [state, action, pending] = useActionState(useFlashAction(deskDeclineDateChange), idle);
  return (
    <details className="rounded-xl border border-dashed border-[#9b2c1f]/50 p-3">
      <summary className="cursor-pointer text-sm font-medium text-[#7d2217]">Decline this change</summary>
      <form action={action} className="mt-3 space-y-3">
        <Hidden fields={head} />
        {paid && <p className="text-sm text-[#7d2217]">The client has paid. Declining tells Finance to refund them.</p>}
        <Field name="Reason, as the client will read it"><input name="reason" required minLength={10} maxLength={1000} className={input} placeholder="This fare does not allow changes. We can price a new one-way ticket instead." /></Field>
        <Problem state={state} />
        <Button type="submit" variant="outline" size="sm" disabled={pending}>{pending ? "Declining…" : "Decline and tell the client"}</Button>
      </form>
    </details>
  );
}
