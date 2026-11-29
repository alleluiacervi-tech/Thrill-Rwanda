"use client";

import { useActionState } from "react";
import { quoteFxportRefund, type RefundQuoteState } from "@/app/actions/fxport-refund";

const initial: RefundQuoteState = { status: "idle" };
const time = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kigali" });

/** Shows what the airline would refund now, before the desk advises the client. Cancels nothing. */
export function FxportRefundQuote({ reference }: { reference: string }) {
  const [state, action, pending] = useActionState(quoteFxportRefund, initial);
  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="reference" value={reference} />
      <button type="submit" disabled={pending} className="rounded-full border border-[var(--line-strong)] px-4 py-1.5 text-sm font-semibold hover:bg-[var(--paper-sunken)] disabled:opacity-60">
        {pending ? "Asking FX-Port…" : "Check the refund if cancelled now"}
      </button>
      {state.status === "ok" ? (
        <p role="status" className="text-sm">
          The airline would refund <b className="tnum">{state.refund}</b> to the FX-Port wallet. This quote holds until {time(state.expiresAt)}, Kigali time.
          Nothing has been cancelled; confirm in FX-Port only after the client agrees, then settle their refund in Finance.
        </p>
      ) : state.status === "error" ? (
        <p role="alert" className="text-sm text-clay-700">{state.message}</p>
      ) : (
        <p className="text-xs text-[var(--ink-muted)]">Read-only: asks the airline for today&apos;s refund amount. Nothing is cancelled.</p>
      )}
    </form>
  );
}
