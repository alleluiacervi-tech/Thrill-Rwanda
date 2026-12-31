"use client";
import * as React from "react";
import { useFlashAction } from "@/components/dashboard/flash";
import { useActionState } from "react";
import { saveEnquiryTriage } from "@/app/actions/enquiry-triage";
import { Button } from "@/components/ui/button";
import { type EnquiryActionState } from "@/lib/enquiry-workflow";
import { stageWord } from "@/lib/enquiry-words";

const field =
  "mt-1.5 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--paper-raised)] px-3 py-2.5 text-sm";
const name = "text-sm font-medium";
const hint = "mt-1.5 text-xs text-[var(--ink-muted)]";

/** 9 in the morning in Kigali, some days from now, as the date field wants it. */
const morning = (days: number) =>
  `${new Date(Date.now() + 7_200_000 + days * 86_400_000).toISOString().slice(0, 10)}T09:00`;

export function EnquiryTriageForm({
  reference,
  version,
  status,
  ownerId,
  actorId,
  admin,
  finance,
  followUp,
  owners,
  transitions,
}: {
  reference: string;
  version: number;
  status: string;
  ownerId: string | null;
  actorId: string;
  admin: boolean;
  finance: boolean;
  followUp: string;
  owners: { id: string; fullName: string }[];
  transitions: string[];
}) {
  const [state, action, pending] = useActionState(useFlashAction(saveEnquiryTriage), {
    status: "idle",
  } as EnquiryActionState);
  const [stage, setStage] = React.useState(status);
  const [owner, setOwner] = React.useState(ownerId ?? "");
  const [due, setDue] = React.useState(followUp);
  const changed = stage !== status;
  const closing = changed && ["CANCELLED", "LOST", "REFUNDED"].includes(stage);
  const proof = changed && ["QUOTE_SENT", "AWAITING_PAYMENT", "PARTNER_PROCESSING", "CONFIRMED", "COMPLETED", "REFUNDED"].includes(stage);

  return (
    <form
      action={action}
      onReset={(e) => e.preventDefault()}
      className="rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-5"
    >
      <h2 className="font-semibold">Update this request</h2>
      <input type="hidden" name="reference" value={reference} />
      <input type="hidden" name="version" value={version} />
      {state.status === "error" && state.message ? (
        <p role="alert" className="mt-3 rounded-lg bg-clay-100 px-3 py-2 text-sm text-clay-800">
          {state.message}
        </p>
      ) : null}
      <fieldset disabled={pending} className="mt-4 grid gap-5">
        <label className="block">
          <span className={name}>Stage</span>
          <select
            name="status"
            className={field}
            value={stage}
            onChange={(e) => {
              setStage(e.target.value);
              // A stage can only change on a request someone looks after, so offer yourself.
              if (admin && !owner && e.target.value !== status && owners.some((o) => o.id === actorId)) setOwner(actorId);
            }}
          >
            <option value={status}>{stageWord(status)}</option>
            {transitions.map((s) => (
              <option key={s} value={s}>
                {stageWord(s)}
              </option>
            ))}
          </select>
          <span className={`${hint} block`}>Quotes, payments and confirmations move the later stages on by themselves.</span>
        </label>
        {closing ? (
          <label className="block">
            <span className={name}>Why did it stop?</span>
            <textarea name="reason" required minLength={5} maxLength={1000} rows={2} className={field} placeholder="For example: chose other dates" />
          </label>
        ) : null}
        {proof ? (
          <label className="block">
            <span className={name}>What confirms this?</span>
            <textarea
              name="evidence"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              className={field}
              placeholder="A payment or supplier reference. No card details or ID copies."
            />
          </label>
        ) : null}
        {!finance && (
          <>
            {admin ? (
              <label className="block">
                <span className={name}>Who is looking after it?</span>
                <select name="ownerId" className={field} value={owner} onChange={(e) => setOwner(e.target.value)}>
                  <option value="">Nobody yet</option>
                  {owners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.fullName}
                      {o.id === actorId ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div>
                <input type="hidden" name="ownerId" value={actorId} />
                <p className={name}>Who is looking after it?</p>
                <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
                  {ownerId ? "You are." : "Nobody yet. Saving makes it yours."}
                </p>
              </div>
            )}
            <div>
              <label className="block">
                <span className={name}>Remind us to follow up</span>
                <input name="followUp" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={field} />
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[
                  { text: "Tomorrow", days: 1 },
                  { text: "In 3 days", days: 3 },
                  { text: "Next week", days: 7 },
                ].map((quick) => (
                  <button
                    key={quick.days}
                    type="button"
                    onClick={() => setDue(morning(quick.days))}
                    className="min-h-9 rounded-full border border-[var(--line)] px-3 text-xs font-medium transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--paper-sunken)]"
                  >
                    {quick.text}
                  </button>
                ))}
              </div>
              <p className={hint}>Kigali time.</p>
            </div>
            <label className="block">
              <span className={name}>Note for the team</span>
              <textarea name="note" rows={3} maxLength={2000} className={field} placeholder="The client does not see this" />
            </label>
          </>
        )}
      </fieldset>
      <Button type="submit" disabled={pending} className="mt-5 w-full">
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
