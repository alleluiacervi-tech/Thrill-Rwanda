"use client";
import { useActionState, useState } from "react";
import { ArrowRight, CalendarClock, CalendarDays, Info, Phone, PlaneTakeoff, TriangleAlert } from "lucide-react";
import { clientAcceptDateChange, clientRequestDateChange, clientWithdrawDateChange, staffRequestDateChange, type DateChangeState } from "@/app/actions/date-changes";
import { useFlashAction } from "@/components/dashboard/flash";
import { Button } from "@/components/ui/button";
import { daysBetween, FLEXIBILITY, FLEXIBILITY_LABEL, longDate, TIME_OF_DAY_LABEL, TIMES_OF_DAY, type JourneyChoice } from "@/lib/date-change-rules";
import { cn } from "@/lib/utils";

const idle: DateChangeState = { status: "idle" };
const field = "mt-1.5 block w-full rounded-xl border border-[var(--line-strong)] bg-white px-3 py-2.5 text-[15px] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-forest-800";
const legend = "text-sm font-semibold text-[var(--ink)]";

function Problem({ state }: { state: DateChangeState }) {
  if (state.status !== "error" || !state.message) return null;
  return <p role="alert" className="rounded-xl border border-[#9b2c1f] bg-[#fdf0ee] px-4 py-3 text-sm text-[#7d2217]">{state.message}</p>;
}

/** A choice shown as a pill; the radio input stays real for keyboards and screen readers. */
function Chip({ name, value, checked, onChange, children }: { name: string; value: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className={cn("inline-flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors",
      checked ? "border-forest-800 bg-forest-800 text-bone-50" : "border-[var(--line-strong)] bg-white text-[var(--ink)] hover:border-forest-800")}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

export type { JourneyChoice } from "@/lib/date-change-rules";

/** The traveller picks a flight on their ticket and asks to move it. Nothing is charged here. */
export function ChangeDates({ reference, journeys, passengers, changeRule, phone, phoneHref, staff = false }: {
  reference: string; journeys: JourneyChoice[]; passengers: { id: string; name: string }[]; changeRule: string; phone: string; phoneHref: string; staff?: boolean;
}) {
  const firstOpen = [...journeys].reverse().find((j) => j.changeable && !j.openRequest);
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      {journeys.map((j) => {
        const open = picked === j.index;
        const status = !j.changeable ? "Flown" : j.openRequest ? "Request open" : null;
        return (
          <div key={j.index} className={cn("rounded-2xl border bg-white transition-shadow", open ? "border-forest-800 shadow-[var(--shadow-lift)]" : "border-[var(--line)]")}>
            <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-forest-100 text-forest-800" aria-hidden><PlaneTakeoff className="size-5" /></span>
              <div className="min-w-[12rem] flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">{j.label}</p>
                <p className="mt-0.5 text-lg font-semibold text-[var(--ink)]">{j.route}</p>
                <p className="text-sm text-[var(--ink-muted)]">{longDate(j.departDate)} · {j.flights}</p>
              </div>
              {status ? (
                <span className="rounded-full border border-[var(--line-strong)] px-3 py-1 text-sm font-medium text-[var(--ink-muted)]">{status}</span>
              ) : (
                <Button type="button" variant={open ? "quiet" : j.index === firstOpen?.index ? "accent" : "outline"} onClick={() => setPicked(open ? null : j.index)} aria-expanded={open}>
                  <CalendarDays className="size-4" aria-hidden />{open ? "Close" : "Change this date"}
                </Button>
              )}
            </div>
            {open && !j.openRequest && <RequestForm reference={reference} journey={j} passengers={passengers} changeRule={changeRule} phone={phone} phoneHref={phoneHref} staff={staff} />}
          </div>
        );
      })}
    </div>
  );
}

function RequestForm({ reference, journey, passengers, changeRule, phone, phoneHref, staff }: {
  reference: string; journey: JourneyChoice; passengers: { id: string; name: string }[]; changeRule: string; phone: string; phoneHref: string; staff: boolean;
}) {
  const [state, action, pending] = useActionState(useFlashAction(staff ? staffRequestDateChange : clientRequestDateChange), idle);
  const [date, setDate] = useState("");
  const [flex, setFlex] = useState<(typeof FLEXIBILITY)[number]>("EXACT");
  const [time, setTime] = useState<(typeof TIMES_OF_DAY)[number]>("ANY");
  const shift = date ? daysBetween(journey.departDate, date) : 0;
  return (
    <form action={action} className="space-y-6 border-t border-[var(--line)] p-4 sm:p-6">
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="journey" value={journey.index} />
      {journey.urgent && (
        <p role="note" className="flex gap-3 rounded-xl border border-[#9b2c1f] bg-[#fdf0ee] p-4 text-sm text-[#7d2217]">
          <Phone className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>This flight leaves very soon. Send the request and also call us on <a href={phoneHref} className="font-semibold underline">{phone}</a> so we can act before it departs.</span>
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,18rem)_1fr]">
        <label className="block">
          <span className={legend}>New date</span>
          <input type="date" name="newDate" required min={journey.min} max={journey.max} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          <span className="mt-2 block min-h-5 text-sm text-[var(--ink-muted)]" aria-live="polite">
            {date && shift !== 0 ? `${Math.abs(shift)} day${Math.abs(shift) === 1 ? "" : "s"} ${shift > 0 ? "later" : "earlier"} than ${longDate(journey.departDate)}` : `Currently ${longDate(journey.departDate)}`}
          </span>
        </label>
        <div className="space-y-4">
          <fieldset>
            <legend className={legend}>How flexible are you?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {FLEXIBILITY.map((f) => <Chip key={f} name="flexibility" value={f} checked={flex === f} onChange={() => setFlex(f)}>{FLEXIBILITY_LABEL[f]}</Chip>)}
            </div>
          </fieldset>
          <fieldset>
            <legend className={legend}>Preferred time</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {TIMES_OF_DAY.map((t) => <Chip key={t} name="timeOfDay" value={t} checked={time === t} onChange={() => setTime(t)}>{TIME_OF_DAY_LABEL[t]}</Chip>)}
            </div>
          </fieldset>
        </div>
      </div>

      {passengers.length > 1 && (
        <fieldset>
          <legend className={legend}>Who is changing?</legend>
          <p className="text-sm text-[var(--ink-muted)]">Untick anyone keeping the original date. Travellers on one booking usually change together.</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            {passengers.map((p) => (
              <label key={p.id} className="flex min-h-10 items-center gap-2.5 text-[15px]">
                <input type="checkbox" name="passengerIds" value={p.id} defaultChecked className="size-4 accent-forest-800" />{p.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <label className="block">
        <span className={legend}>Anything we should know? <span className="font-normal text-[var(--ink-muted)]">(optional)</span></span>
        <textarea name="note" rows={2} maxLength={1000} className={field} placeholder="For example: staying for a wedding, can fly any day that week." />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-forest-100 p-4 text-sm text-forest-950">
          <p className="flex items-center gap-2 font-semibold"><Info className="size-4" aria-hidden />What happens next</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>We check seats and the price with the airline.</li>
            <li>You see the full cost here: airline change fee, any fare difference and our service fee.</li>
            <li>If you approve, you pay by mobile money or card and we issue your new ticket.</li>
          </ol>
          <p className="mt-2">Sending this request costs nothing and does not change your booking.</p>
        </div>
        <div className="rounded-xl border border-sun-500 bg-sun-100 p-4 text-sm text-forest-950">
          <p className="flex items-center gap-2 font-semibold"><TriangleAlert className="size-4" aria-hidden />Before you send</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Do not miss your current flight while you wait. A missed flight can cancel the rest of the ticket.</li>
            <li>Check that your visa or permitted stay covers the extra days.</li>
            {changeRule && <li>Your fare: {changeRule}</li>}
          </ul>
        </div>
      </div>

      <Problem state={state} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="accent" disabled={pending || !date}>{pending ? "Sending…" : "Ask for this date"}<ArrowRight className="size-4" aria-hidden /></Button>
        <span className="text-sm text-[var(--ink-muted)]">No charge until you approve a price.</span>
      </div>
    </form>
  );
}

/** The traveller approves the price with their name; paid changes go straight to the payment page. */
export function ApproveChange({ reference, requestId, round, total, validUntil, name }: {
  reference: string; requestId: string; round: number; total: string; validUntil: string; name: string;
}) {
  const [state, action, pending] = useActionState(useFlashAction(clientAcceptDateChange), idle);
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-forest-800 bg-white p-4 sm:p-5">
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="round" value={round} />
      <label className="block max-w-md">
        <span className={legend}>Your full name</span>
        <input name="signedName" required minLength={3} maxLength={120} defaultValue={name} autoComplete="name" className={field} />
      </label>
      <label className="flex gap-3 text-sm text-[var(--ink)]">
        <input type="checkbox" name="agree" required className="mt-0.5 size-4 shrink-0 accent-forest-800" />
        <span>I approve this change. I understand the new ticket follows the airline&apos;s fare rules and that this price holds only until {validUntil}, Kigali time.</span>
      </label>
      <Problem state={state} />
      <Button type="submit" variant="accent" disabled={pending}>
        {pending ? "Saving…" : total ? `Approve and pay ${total}` : "Approve the change"}<ArrowRight className="size-4" aria-hidden />
      </Button>
    </form>
  );
}

export function WithdrawChange({ reference, requestId }: { reference: string; requestId: string }) {
  const [state, action, pending] = useActionState(useFlashAction(clientWithdrawDateChange), idle);
  const [sure, setSure] = useState(false);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="requestId" value={requestId} />
      {sure ? (
        <>
          <span className="text-sm text-[var(--ink)]">Keep your current dates and cancel this request?</span>
          <Button type="submit" variant="outline" size="sm" disabled={pending}>{pending ? "Withdrawing…" : "Yes, withdraw"}</Button>
          <Button type="button" variant="quiet" size="sm" onClick={() => setSure(false)}>No</Button>
        </>
      ) : (
        <button type="button" onClick={() => setSure(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-muted)] underline underline-offset-4 hover:text-[var(--ink)]">
          <CalendarClock className="size-4" aria-hidden />Keep my current dates
        </button>
      )}
      <Problem state={state} />
    </form>
  );
}
