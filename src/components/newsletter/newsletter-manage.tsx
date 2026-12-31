"use client";

import { useActionState } from "react";
import { confirmNewsletterAction, leaveNewsletterAction, type NewsletterState } from "@/app/actions/newsletter";
import { Button } from "@/components/ui/button";

export function NewsletterManage({ token, mode }: { token: string; mode: "confirm" | "leave" }) {
  const [state, action, pending] = useActionState(
    () => (mode === "confirm" ? confirmNewsletterAction(token) : leaveNewsletterAction(token)),
    { status: "idle" } as NewsletterState,
  );
  if (state.status !== "idle") {
    return <p role={state.status === "error" ? "alert" : "status"} className="mt-6 text-lg leading-relaxed">{state.message}</p>;
  }
  return (
    <form action={action} className="mt-6 space-y-6">
      <p className="text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">
        {mode === "confirm"
          ? "Press the button and you will get our newsletter: new trips, Tembera i Wacu dates and stories from Rwanda."
          : "Press the button and we will stop sending you the newsletter. Emails about your own trips and requests are not affected."}
      </p>
      <Button type="submit" size="lg" variant={mode === "confirm" ? "accent" : "outline"} disabled={pending}>
        {pending ? "One moment…" : mode === "confirm" ? "Confirm my subscription" : "Unsubscribe"}
      </Button>
    </form>
  );
}
