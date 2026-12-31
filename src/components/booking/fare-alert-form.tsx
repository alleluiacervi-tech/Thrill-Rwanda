"use client";

import { useActionState } from "react";
import Link from "next/link";
import { BellRing, CheckCircle2 } from "lucide-react";
import { signUpFareAlert, type FareAlertState } from "@/app/actions/fare-alerts";
import { Button } from "@/components/ui/button";

const initial: FareAlertState = { status: "idle" };

/** "Email me when fares to {city} drop": double opt-in, one route per sign-up. */
export function FareAlertForm({ destination, city }: { destination: string; city: string }) {
  const [state, action, pending] = useActionState(signUpFareAlert, initial);
  if (state.status === "done") {
    return (
      <p role="status" className="flex items-start gap-3 rounded-[var(--radius-card)] border border-forest-200 bg-forest-100/60 p-5 text-sm leading-relaxed text-forest-950">
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="rounded-[var(--radius-card)] border border-[var(--line)] bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl">
        <BellRing className="size-5 text-forest-700" aria-hidden /> Get an email when fares to {city} drop
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
        From our daily fare check: only when a fare is at least 5% lower than the last one we sent, at most every three days. Stop any time from the email.
      </p>
      <input type="hidden" name="destination" value={destination} />
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Email</span>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="h-12 w-full rounded-[2px] border border-[var(--line-strong)] px-5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lake-600"
          />
        </label>
        <Button type="submit" variant="accent" disabled={pending} className="h-12">
          {pending ? "Sending…" : "Email me"}
        </Button>
      </div>
      <label className="mt-3 flex items-start gap-2.5 text-xs leading-relaxed text-[var(--ink-muted)]">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 accent-forest-700" />
        <span>
          Email me fare drops for this route. See the{" "}
          <Link href="/legal/privacy" className="underline underline-offset-2">
            privacy notice
          </Link>
          .
        </span>
      </label>
      {state.status === "error" ? (
        <p role="alert" className="mt-3 text-sm text-clay-800">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
