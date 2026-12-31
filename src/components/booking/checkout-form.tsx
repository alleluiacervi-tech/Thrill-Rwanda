"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { AlertTriangle, Phone } from "lucide-react";
import { confirmBooking, leaveCheckout, type ConfirmState } from "@/app/actions/checkout";
import { DocumentUpload, type UploadedDocument } from "@/components/booking/document-upload";
import { ProcessingOverlay } from "@/components/booking/processing-overlay";
import { SignaturePad } from "@/components/booking/signature-pad";
import { Labelled, fieldCls } from "@/components/dashboard/listing-fields";
import { Button } from "@/components/ui/button";
import { useSite } from "@/components/layout/site-context";

const initial: ConfirmState = { status: "idle" };

/** How this booking is paid: online now, by phone (gateway off), or at the hotel. */
export type CheckoutMode = "online" | "phone" | "property";

const METHOD_COPY: Record<CheckoutMode, { title: string; note: string }> = {
  online: {
    title: "You pay online",
    note: "The next page shows the exact amount and the ways to pay. Nothing is charged until you pay there.",
  },
  phone: {
    title: "You pay through the desk",
    note: "Confirm first, then call or WhatsApp {phone} and we'll give you payment instructions. Nothing is charged on this page.",
  },
  property: {
    title: "You pay at the hotel",
    note: "Nothing is paid online for a hotel stay. The hotel confirms your room and you pay when you arrive.",
  },
};

/** How they will pay, the agreement for car hire, the terms, then confirm. */
export function CheckoutForm({
  reference,
  buttonLabel,
  mode,
  note,
  agreement,
  documents = [],
  documentAccept = "",
  documentNotice,
}: {
  reference: string;
  /** e.g. "Confirm and pay $534 deposit" */
  buttonLabel: string;
  mode: CheckoutMode;
  /** Deposit wording, shown under the button when only part is charged now. */
  note?: string;
  /** Car hire, not yet signed: the agreement text, rendered on the server. */
  agreement?: React.ReactNode;
  /** Car hire: the licence and ID copies still to upload, or already uploaded. */
  documents?: { kind: string; label: string; hint: string; uploaded?: UploadedDocument }[];
  documentAccept?: string;
  documentNotice?: string;
}) {
  const site = useSite();
  const [state, action, pending] = useActionState(confirmBooking, initial);

  // Open the booking or payment page after saving the terms.
  React.useEffect(() => {
    if (state.status === "redirect") window.location.href = state.url;
  }, [state]);

  // The agreement unlocks once its end has been scrolled into view.
  const [read, setRead] = React.useState(!agreement);
  const [hasInk, setHasInk] = React.useState(!agreement);
  // Every required document uploaded before Confirm unlocks.
  const [uploaded, setUploaded] = React.useState(
    () => new Set(documents.filter((d) => d.uploaded).map((d) => d.kind)),
  );
  const documentsDone = documents.every((d) => uploaded.has(d.kind));
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const checkRead = React.useCallback(() => {
    const el = scrollRef.current;
    if (el && el.scrollTop + el.clientHeight >= el.scrollHeight - 24) setRead(true);
  }, []);
  React.useEffect(() => {
    if (!agreement) return;
    checkRead();
    window.addEventListener("resize", checkRead);
    return () => window.removeEventListener("resize", checkRead);
  }, [agreement, checkRead]);

  // Dispatched by hand so a refused attempt keeps the typed name and terms tick.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    React.startTransition(() => action(data));
  }

  const leaving = state.status === "redirect";
  const blocked = state.status === "error" && !state.retryable;
  // The number in the note is the admin's current one.
  const copy = { ...METHOD_COPY[mode], note: METHOD_COPY[mode].note.replace("{phone}", site.contact.phone) };

  return (
    <div className="min-w-0">
      {pending || leaving ? <ProcessingOverlay /> : null}
      <section className="border-t border-[var(--line-strong)] pt-6">
        <h2 className="text-2xl sm:text-[1.75rem]">{copy.title}</h2>
        <p className="mt-3 max-w-prose leading-relaxed text-[var(--ink-muted)]">{copy.note}</p>
      </section>

      <form id="checkout" onSubmit={onSubmit} className="mt-12 space-y-12">
        <input type="hidden" name="reference" value={reference} />

        {documents.length ? (
          <section className="space-y-4 border-t border-[var(--line-strong)] pt-6">
            <div>
              <h2 className="text-2xl sm:text-[1.75rem]">Your documents</h2>
              <p className="mt-3 max-w-prose leading-relaxed text-[var(--ink-muted)]">
                {documentNotice ?? "Before you upload anything, ask the desk why we need it and how long we keep it. Uploads may not be open yet."}
              </p>
            </div>
            {documents.map((d) => (
              <DocumentUpload
                key={d.kind}
                reference={reference}
                kind={d.kind}
                label={d.label}
                hint={d.hint}
                accept={documentAccept}
                initial={d.uploaded}
                onChange={(ok) =>
                  setUploaded((prev) => {
                    const next = new Set(prev);
                    if (ok) next.add(d.kind);
                    return next;
                  })
                }
              />
            ))}
          </section>
        ) : null}

        {agreement ? (
          <section className="space-y-4 border-t border-[var(--line-strong)] pt-6">
            <div>
              <h2 className="text-2xl sm:text-[1.75rem]">Car hire agreement</h2>
              <p className="mt-3 max-w-prose leading-relaxed text-[var(--ink-muted)]">
                Filled in with your details and this vehicle. Read it to the end, then sign below.
              </p>
            </div>
            <div
              ref={scrollRef}
              onScroll={checkRead}
              className="max-h-80 overflow-y-auto rounded-[var(--radius-inset)] border border-[var(--line)] bg-[var(--paper-sunken)] p-5"
            >
              {agreement}
            </div>
            {!read ? (
              <p className="text-2xs text-[var(--ink-faint)]">Scroll to the end of the agreement to sign it.</p>
            ) : null}
            <fieldset disabled={!read} className="space-y-4 disabled:opacity-50">
              <Labelled label="Your full name" hint="As it appears on your driving licence.">
                <input name="signedName" required minLength={3} maxLength={120} className={fieldCls} />
              </Labelled>
              <SignaturePad name="signature" label="Signature" onChange={setHasInk} />
            </fieldset>
          </section>
        ) : null}

        <section className="border-t border-[var(--line-strong)] pt-6">
        <h2 className="text-2xl sm:text-[1.75rem]">Terms</h2>
        <label className="mt-4 flex items-start gap-3.5 leading-relaxed">
          <input type="checkbox" name="termsAccepted" required className="mt-1 size-5 shrink-0 accent-forest-800" />
          <span>
            I have read and agree to the{" "}
            <Link href="/legal/terms" target="_blank" className="font-medium underline underline-offset-4 hover:no-underline">
              Terms and Conditions
            </Link>{" "}
            and the{" "}
            <Link href="/legal/cancellation" target="_blank" className="font-medium underline underline-offset-4 hover:no-underline">
              Cancellation Policy
            </Link>{" "}
            of {site.name}.
          </span>
        </label>
        </section>

        {state.status === "error" ? (
          <p
            role="alert"
            className="flex items-start gap-2.5 border-l-4 border-red-700 bg-red-50 p-4 text-sm leading-relaxed text-red-900"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>{state.message}</span>
          </p>
        ) : null}
      </form>

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row">
        {/* Its own form: going back must not need the terms ticked. */}
        <form action={leaveCheckout}>
          <input type="hidden" name="reference" value={reference} />
          <Button type="submit" variant="outline" size="lg" className="w-full" disabled={pending || leaving}>
            Change details
          </Button>
        </form>
        {blocked ? (
          <Button href={site.contact.phoneHref} variant="primary" size="lg" className="sm:flex-1">
            <Phone className="size-4" />
            Call {site.contact.phone}
          </Button>
        ) : (
          <Button
            type="submit"
            form="checkout"
            variant="accent"
            size="lg"
            className="sm:flex-1"
            disabled={pending || leaving || !read || !hasInk || !documentsDone}
          >
            {pending || leaving ? (mode === "online" ? "Preparing payment…" : "Confirming…") : buttonLabel}
          </Button>
        )}
      </div>

      {!documentsDone ? (
        <p className="mt-4 text-sm font-semibold">Upload your documents above to confirm.</p>
      ) : null}
      {note ? <p className="mt-5 text-sm text-[var(--ink-muted)]">{note}</p> : null}
      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">
        Changing your details lets go of the dates you&rsquo;re holding, so you&rsquo;ll choose them again.
      </p>
    </div>
  );
}
