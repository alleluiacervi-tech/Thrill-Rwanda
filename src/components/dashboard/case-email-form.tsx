"use client";
import { useActionState } from "react";
import { sendCaseEmail } from "@/app/actions/case-email";
import { Fold } from "@/components/dashboard/dash-ui";
import { Button } from "@/components/ui/button";
import type { EnquiryActionState } from "@/lib/enquiry-workflow";

const field = "mt-1 w-full rounded-lg border border-[var(--line)] p-3";
export function CaseEmailForm({ reference, version, email }: { reference: string; version: number; email: string }) {
  const [state, action, pending] = useActionState(sendCaseEmail, { status: "idle" } as EnquiryActionState);
  return (
    <Fold title="Write an email" description={`To ${email}, from the company address`} open={state.status !== "idle"}>
    <form action={action} onReset={(event) => event.preventDefault()} className="space-y-4">
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="version" value={version} />
      <fieldset key={version} disabled={pending} className="space-y-3">
        <label className="block">Subject<input name="subject" className={field} required maxLength={150} /></label>
        <label className="block">Message<textarea name="body" className={field} rows={4} required maxLength={5000} /></label>
        <Button type="submit">{pending ? "Sending…" : "Send email"}</Button>
      </fieldset>
      {state.message && <p role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}
    </form>
    </Fold>
  );
}
