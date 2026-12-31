"use client";

import * as React from "react";
import { useActionState } from "react";
import { submitCancellation, type CancelState } from "@/app/actions/booking";
import { Button } from "@/components/ui/button";

const initial: CancelState = { status: "idle" };

/**
 * Cancellation is behind a confirm step because it releases inventory
 * immediately and can't be undone by the customer.
 */
export function CancelBookingForm({ reference }: { reference: string }) {
  const [confirming, setConfirming] = React.useState(false);
  const [state, action, pending] = useActionState(submitCancellation, initial);

  if (!confirming) {
    return (
      <div className="border-t border-[var(--line-strong)] pt-6">
        <h2 className="text-2xl">Need to cancel?</h2>
        <p className="mt-2 leading-relaxed text-[var(--ink-muted)]">
          Free up to 72 hours before the start date. After that the standard
          cancellation policy applies.
        </p>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4 hover:no-underline"
        >
          Cancel this booking
        </button>
      </div>
    );
  }

  return (
    <form
      action={action}
      className="border-l-4 border-red-700 bg-red-50 p-6"
    >
      <input type="hidden" name="reference" value={reference} />

      <h2 className="text-2xl text-red-900">
        Cancel this booking?
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-red-900">
        This releases your place immediately and can&rsquo;t be undone.
      </p>

      {state.status === "error" && state.message ? (
        <p role="alert" className="mt-4 text-2xs font-medium text-red-800">
          {state.message}
        </p>
      ) : null}

      <label className="mt-4 flex flex-col gap-1.5">
        <span className="text-sm font-semibold text-red-900">
          Reason (optional)
        </span>
        <textarea
          name="reason"
          rows={2}
          className="w-full rounded-[var(--radius-inset)] border border-red-200 bg-white px-3 py-2 text-sm outline-none focus-visible:border-red-400"
          placeholder="Plans changed…"
        />
      </label>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Cancelling…" : "Cancel booking"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setConfirming(false)}
        >
          Keep booking
        </Button>
      </div>
    </form>
  );
}
