"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, Plus } from "lucide-react";
import { createProviderInline } from "@/app/actions/provider-desk";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shared field furniture for the listing forms. Extracted so vehicle, tour
 * and hotel forms stay visually identical — three hand-rolled copies drift
 * the moment one of them gets a tweak.
 */

// Neutral grey placeholder, not the warm bone-500 the rest of the palette
// uses — against near-black values a brown placeholder reads as dim text
// rather than as a hint.
export const fieldCls =
  "w-full rounded-[var(--radius-inset)] border border-[var(--line-strong)] bg-[var(--paper-raised)] px-4 py-3 text-sm text-[var(--ink)] placeholder:text-[#9a9a9a] outline-none transition-colors focus-visible:border-lake-600";

const labelCls =
  "flex flex-col gap-1.5 text-2xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-faint)]";

export function Labelled({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn(labelCls, className)}>
      {label}
      {children}
      {hint && !error ? (
        <span className="font-normal normal-case tracking-normal text-[var(--ink-faint)]">
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="font-medium normal-case tracking-normal text-red-700">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export function FormBanner({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="flex items-start gap-3 rounded-[var(--radius-inset)] border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-900"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}

export type ProviderOption = {
  id: string;
  businessName: string;
  kind: "CAR" | "HOTEL" | "TOUR";
};

const KIND_LABEL = {
  CAR: "car hire",
  HOTEL: "hotel owner",
  TOUR: "tour operator",
} as const;

// Admin only. A provider never sees this and never submits `providerId`.
// "New provider" adds a partner the desk manages (no login) without leaving
// the listing form: the panel calls the action directly, because a form
// cannot sit inside another form, and the new provider is selected at once.
export function ProviderSelect({
  providers: initial,
  kind,
  error,
  defaultValue,
}: {
  providers: ProviderOption[];
  /** The category being listed; a new provider is approved for it. */
  kind: ProviderOption["kind"];
  error?: string;
  defaultValue?: string;
}) {
  const [providers, setProviders] = React.useState(initial);
  const [selected, setSelected] = React.useState(defaultValue ?? "");
  const [adding, setAdding] = React.useState(initial.length === 0);

  return (
    <div className="space-y-3">
      <Labelled
        label="Listing belongs to"
        hint={
          adding
            ? undefined
            : "The partner who delivers it. Managed partners never log in; the desk runs their listings."
        }
        error={error}
      >
        <span className="flex flex-col gap-2 sm:flex-row">
          <select
            name="providerId"
            required
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className={cn(fieldCls, "sm:flex-1")}
          >
            <option value="" disabled>
              {providers.length ? "Choose a provider…" : "No provider yet: add one"}
            </option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.businessName} — {KIND_LABEL[p.kind]}
              </option>
            ))}
          </select>
          {!adding ? (
            <Button type="button" variant="outline" onClick={() => setAdding(true)} className="shrink-0 normal-case tracking-normal">
              <Plus className="size-4" aria-hidden />
              New provider
            </Button>
          ) : null}
        </span>
      </Labelled>
      {adding ? (
        <NewProviderPanel
          kind={kind}
          onCancel={providers.length ? () => setAdding(false) : undefined}
          onCreated={(p) => {
            setProviders((list) => [...list, p].sort((a, b) => a.businessName.localeCompare(b.businessName)));
            setSelected(p.id);
            setAdding(false);
          }}
        />
      ) : null}
    </div>
  );
}

function NewProviderPanel({
  kind,
  onCancel,
  onCreated,
}: {
  kind: ProviderOption["kind"];
  onCancel?: () => void;
  onCreated: (p: ProviderOption) => void;
}) {
  const [values, setValues] = React.useState({ businessName: "", contactName: "", phone: "", contactEmail: "", city: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [message, setMessage] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const save = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await createProviderInline({ ...values, kinds: [kind] });
      if (result.status === "ok") {
        onCreated(result.provider.kind === kind ? result.provider : { ...result.provider, kind });
      } else {
        setErrors(result.fieldErrors ?? {});
        setMessage(result.message);
      }
    });

  // Enter in a panel field would submit the listing form around it; save the provider instead.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    }
  };

  return (
    <div
      role="group"
      aria-label="New provider"
      onKeyDown={onKeyDown}
      className="space-y-4 rounded-[var(--radius-inset)] border border-forest-300 bg-forest-50 p-4"
    >
      <div>
        <p className="text-sm font-semibold text-forest-900">New provider</p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
          Added as verified and managed by the desk: they do not need a login. You can add the rest of their details
          and a login later on the providers page.
        </p>
      </div>
      {message ? <p role="alert" className="text-sm text-red-700">{message}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled label="Business name" error={errors.businessName} className="sm:col-span-2">
          <input value={values.businessName} onChange={set("businessName")} required maxLength={160} className={fieldCls} autoFocus />
        </Labelled>
        <Labelled label="Contact person" error={errors.contactName}>
          <input value={values.contactName} onChange={set("contactName")} maxLength={120} className={fieldCls} />
        </Labelled>
        <Labelled label="Phone" error={errors.phone}>
          <input value={values.phone} onChange={set("phone")} type="tel" maxLength={40} className={fieldCls} />
        </Labelled>
        <Labelled label="Email" error={errors.contactEmail}>
          <input value={values.contactEmail} onChange={set("contactEmail")} type="email" maxLength={200} className={fieldCls} />
        </Labelled>
        <Labelled label="Town" error={errors.city}>
          <input value={values.city} onChange={set("city")} maxLength={80} placeholder="Kigali" className={fieldCls} />
        </Labelled>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="accent" onClick={save} disabled={pending || values.businessName.trim().length < 2}>
          {pending ? "Adding…" : "Add provider and choose it"}
        </Button>
        {onCancel ? (
          <Button type="button" variant="quiet" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** The "this is a draft" explainer every listing form ends with. */
export function DraftNotice({ noun }: { noun: string }) {
  return (
    <p className="flex items-start gap-3 rounded-[var(--radius-inset)] border border-[var(--line)] bg-[var(--paper-sunken)] p-4 text-2xs leading-relaxed text-[var(--ink-muted)]">
      <Info className="mt-px size-4 shrink-0 text-clay-700" />
      {/* Wrapped: in a flex row, the `strong` and the text either side of it
          would each become their own flex item and sit in columns. */}
      <span>
        Saving creates the {noun} as a <strong>draft</strong> and opens its
        calendar for 365 days. Nothing is bookable until you publish it.
      </span>
    </p>
  );
}

/** Shared success panel. */
export function ListingSaved({
  title,
  body,
  previewHref,
  onDone,
  next,
}: {
  title: string;
  body: string;
  previewHref: string;
  onDone: () => void;
  /** The step that finishes the job, e.g. adding dates or publishing. Shown first. */
  next?: { href: string; label: string };
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-forest-300 bg-forest-100 p-8 text-center">
      <CheckCircle2 className="mx-auto size-10 text-forest-600" />
      <h2 className="mt-5 text-2xl text-forest-900">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-forest-800/80">
        {body}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {next ? (
          <Button href={next.href} variant="accent">
            {next.label}
          </Button>
        ) : null}
        <Button variant={next ? "quiet" : "accent"} onClick={onDone}>
          Go to listings
        </Button>
        <Button href={previewHref} variant="quiet">
          Preview page
        </Button>
      </div>
    </div>
  );
}
