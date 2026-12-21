"use client";

import { useActionState } from "react";
import { confirmFareAlertAction, stopFareAlertAction, type FareAlertState } from "@/app/actions/fare-alerts";
import { Button } from "@/components/ui/button";

const initial: FareAlertState = { status: "idle" };

export function FareAlertManage({ token, mode }: { token: string; mode: "confirm" | "stop" | "stopped" }) {
  const [state, action, pending] = useActionState(
    (_prev: FareAlertState) => (mode === "confirm" ? confirmFareAlertAction(token) : stopFareAlertAction(token)),
    initial,
  );
  if (mode === "stopped") return <p className="mt-6 text-[var(--ink-muted)]">This alert is stopped. Sign up again from the route&apos;s page any time.</p>;
  if (state.status !== "idle") {
    return (
      <p role={state.status === "error" ? "alert" : "status"} className="mt-6 text-lg">
        {state.message}
      </p>
    );
  }
  return (
    <form action={action} className="mt-6 space-y-4">
      <p className="text-[var(--ink-muted)]">
        {mode === "confirm"
          ? "Confirm and we will email you when our daily check finds a lower fare."
          : "Stop this alert and we will send no more emails about this route."}
      </p>
      <Button type="submit" variant={mode === "confirm" ? "accent" : "outline"} disabled={pending}>
        {mode === "confirm" ? "Confirm the alert" : "Stop the alert"}
      </Button>
    </form>
  );
}
