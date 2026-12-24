"use client";
import { useActionState } from "react";
import { recordClientAction } from "@/app/actions/client-portal";
import type { OperationsState } from "@/lib/launch-rules";
import { Button } from "@/components/ui/button";
import { SUPPORT_TOPICS } from "@/lib/support-topics";
export function ClientCaseForm({
  hidden,
  accept = false,
}: {
  hidden: Record<string, string | number>;
  accept?: boolean;
}) {
  const [state, action, pending] = useActionState(recordClientAction, {
    status: "idle",
  } as OperationsState);
  const field =
    "mt-2 block w-full rounded-[var(--radius-inset)] border border-[var(--line-strong)] bg-white px-4 py-3 font-normal outline-none focus-visible:border-lake-600";
  return (
    <form
      action={action}
      onReset={(e) => e.preventDefault()}
      className="mt-5 space-y-5"
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={state.status === "error" ? "border-l-4 border-red-700 bg-red-50 p-4 text-red-900" : "border-l-4 border-forest-700 bg-forest-100 p-4 text-forest-950"}
        >
          {state.message}
        </p>
      )}
      {accept ? (
        <>
          <label className="block text-sm font-semibold">
            Your full name
            <input
              name="signedName"
              required
              minLength={3}
              maxLength={120}
              className={field}
            />
          </label>
          <label className="flex gap-3 leading-relaxed">
            <input
              name="checked"
              type="checkbox"
              required
              className="mt-1 size-5 shrink-0 accent-forest-800"
            />
            I have read this exact quotation, its validity, payment deadline,
            supplier conditions and change/cancellation terms and accept it.
          </label>
        </>
      ) : (
        <>
          <label className="block text-sm font-semibold">
            What is it about?
            <select name="category" className={field}>
              {Object.entries(SUPPORT_TOPICS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Tell us what you need
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={2000}
              rows={5}
              className={field}
            />
          </label>
          <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
            Leave out passport scans, card details and passwords. In immediate
            danger, call the local emergency number first.
          </p>
        </>
      )}
      <Button type="submit" disabled={pending || state.status === "ok"}>
        {pending
          ? "Sending…"
          : accept
            ? "Accept this quote"
            : "Send to the desk"}
      </Button>
    </form>
  );
}
