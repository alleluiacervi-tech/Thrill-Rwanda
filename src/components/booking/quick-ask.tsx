"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { submitQuickAsk } from "@/app/actions/quick-ask";
import { useSite } from "@/components/layout/site-context";
import { WhatsAppIcon } from "@/components/layout/whatsapp-button";
import { useChosenResidency } from "@/components/booking/residency-price";
import type { QuickAskState } from "@/lib/quick-ask";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";

/**
 * The 30-second first ask: month, travellers, a name and one way to reply.
 * The desk asks the rest in conversation. Used on trip pages, Tembera i Wacu,
 * the experiences pages and wherever a long form used to be the first step.
 *
 * After sending, the client can carry on in WhatsApp with their reference
 * already typed, so the conversation starts at once.
 */

const initial: QuickAskState = { status: "idle" };

function nextMonths(count: number) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + i, 1));
    return {
      value: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }),
    };
  });
}

export function QuickAsk({
  service = "TRIP",
  journey = "",
  subject,
  title = "Get a price for your dates",
  intro = "Three questions. A person on our Kigali desk replies, usually the same day.",
  tone = "light",
  className,
}: {
  service?: "TRIP" | "FLIGHT" | "GROUP" | "EVENT" | "GENERAL";
  journey?: string;
  /** What the client is asking about, e.g. the trip's name. */
  subject: string;
  title?: string;
  intro?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  const site = useSite();
  const [state, action, pending] = useActionState(submitQuickAsk, initial);
  const [key, setKey] = React.useState("");
  const [page, setPage] = React.useState("");
  const [travellers, setTravellers] = React.useState(2);
  const [channel, setChannel] = React.useState<"WHATSAPP" | "EMAIL">("WHATSAPP");
  // Controlled, so a refused submission keeps what was typed (forms reset after an action).
  const [name, setName] = React.useState("");
  const [contact, setContact] = React.useState("");
  const [consent, setConsent] = React.useState(false);
  const [month, setMonth] = React.useState("");
  const residency = useChosenResidency();
  const months = React.useMemo(() => nextMonths(15), []);
  const dark = tone === "dark";

  // A fresh key per form, made in the browser: retries of one submission never duplicate it.
  React.useEffect(() => {
    queueMicrotask(() => {
      setKey(crypto.randomUUID());
      setPage(window.location.pathname);
    });
  }, []);
  React.useEffect(() => {
    if (state.status === "success") track("quick_ask_sent", { service, subject });
  }, [state, service, subject]);

  const error = (field: string) => (state.status === "error" ? state.fieldErrors?.[field] : undefined);
  const field = cn(
    "h-12 w-full rounded-xl border px-3.5 text-[0.9375rem] outline-none transition focus:ring-2 focus:ring-sun-400",
    dark ? "border-white/20 bg-white/10 text-white placeholder:text-white/50" : "border-[var(--line-strong)] bg-white text-[var(--ink)]",
  );
  const label = cn("mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em]", dark ? "text-white/70" : "text-[var(--ink-faint)]");

  if (state.status === "success") {
    const text = `Hi ${site.name}, this is about my request ${state.reference} (${subject}).`;
    return (
      <div className={cn("rounded-[var(--radius-card)] p-6", dark ? "bg-white/10 text-white" : "bg-forest-100 text-forest-950", className)}>
        <p className="flex items-center gap-2 font-display text-2xl">
          <span className="grid size-8 place-items-center rounded-full bg-forest-800 text-sun-400">
            <Check className="size-4" aria-hidden />
          </span>
          Request received
        </p>
        <p className={cn("mt-3 text-[0.9375rem] leading-relaxed", dark ? "text-white/85" : "text-forest-900")}>
          Your reference is <strong className="tnum">{state.reference.slice(0, 12).toUpperCase()}</strong>. We reply on{" "}
          {channel === "WHATSAPP" ? "WhatsApp" : "email"} with prices for your dates.
        </p>
        {site.contact.whatsapp ? (
          <a
            href={`${site.contact.whatsapp}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("whatsapp_open", { placement: "quick_ask_done" })}
            className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-5 font-semibold text-white hover:bg-[#1fb855]"
          >
            <WhatsAppIcon className="size-5 fill-current" />
            Continue on WhatsApp now
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <form action={action} className={cn("space-y-4", className)} noValidate>
      <div>
        <p className={cn("font-display text-2xl leading-tight", dark ? "text-white" : "text-[var(--ink)]")}>{title}</p>
        <p className={cn("mt-1.5 text-sm leading-relaxed", dark ? "text-white/75" : "text-[var(--ink-muted)]")}>{intro}</p>
      </div>

      <input type="hidden" name="submissionKey" value={key} />
      <input type="hidden" name="service" value={service} />
      <input type="hidden" name="journey" value={journey} />
      <input type="hidden" name="subject" value={subject} />
      <input type="hidden" name="residency" value={residency ?? ""} />
      <input type="hidden" name="page" value={page} />
      {/* Left empty by people; bots fill it. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <label className="block">
          <span className={label}>When</span>
          <select name="month" value={month || months[1]?.value} onChange={(e) => setMonth(e.target.value)} className={field}>
            {months.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
            <option value="FLEXIBLE">I&rsquo;m flexible</option>
          </select>
          {error("month") ? <span className="mt-1 block text-xs text-red-600">{error("month")}</span> : null}
        </label>
        <div>
          <span className={label} id="qa-travellers">Travellers</span>
          <div role="group" aria-labelledby="qa-travellers" className={cn("flex h-12 items-center rounded-xl border", dark ? "border-white/20 bg-white/10" : "border-[var(--line-strong)] bg-white")}>
            <button type="button" aria-label="One fewer" onClick={() => setTravellers((n) => Math.max(1, n - 1))} className="grid h-full w-10 place-items-center">
              <Minus className="size-4" aria-hidden />
            </button>
            <input
              name="travellers"
              inputMode="numeric"
              value={travellers}
              onChange={(e) => setTravellers(Math.max(1, Math.min(500, Number(e.target.value.replace(/\D/g, "")) || 1)))}
              aria-label="Number of travellers"
              className={cn("tnum w-10 bg-transparent text-center font-semibold outline-none", dark ? "text-white" : "text-[var(--ink)]")}
            />
            <button type="button" aria-label="One more" onClick={() => setTravellers((n) => Math.min(500, n + 1))} className="grid h-full w-10 place-items-center">
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      <label className="block">
        <span className={label}>Your name</span>
        <input name="name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className={field} />
        {error("name") ? <span className="mt-1 block text-xs text-red-600">{error("name")}</span> : null}
      </label>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <span className={label.replace("mb-1.5 ", "")}>Reply on</span>
          <span className="flex gap-1 text-xs font-semibold">
            {(["WHATSAPP", "EMAIL"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setChannel(c);
                  setContact("");
                }}
                aria-pressed={channel === c}
                className={cn(
                  "rounded-full px-3 py-1 transition",
                  channel === c
                    ? "bg-forest-800 text-white"
                    : dark
                      ? "text-white/70 hover:text-white"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                )}
              >
                {c === "WHATSAPP" ? "WhatsApp" : "Email"}
              </button>
            ))}
          </span>
        </div>
        <input type="hidden" name="replyChannel" value={channel} />
        <input
          name="contact"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          type={channel === "EMAIL" ? "email" : "tel"}
          autoComplete={channel === "EMAIL" ? "email" : "tel"}
          placeholder={channel === "EMAIL" ? "you@example.com" : "+250 7XX XXX XXX"}
          aria-label={channel === "EMAIL" ? "Email address" : "WhatsApp number"}
          className={field}
        />
        {error("contact") ? <span className="mt-1 block text-xs text-red-600">{error("contact")}</span> : null}
      </div>

      <label className={cn("flex items-start gap-2.5 text-xs leading-relaxed", dark ? "text-white/75" : "text-[var(--ink-muted)]")}>
        <input type="checkbox" name="consent" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-forest-800" />
        <span>
          Contact me about this request. See the{" "}
          <Link href="/legal/privacy" target="_blank" className="underline underline-offset-2">
            privacy notice
          </Link>
          .
        </span>
      </label>
      {error("consent") ? <span className="block text-xs text-red-600">{error("consent")}</span> : null}

      {state.status === "error" && !state.fieldErrors ? (
        <p role="alert" className="text-sm text-red-600">{state.message}</p>
      ) : null}

      <button
        type="submit"
        disabled={pending || !key}
        data-service={service === "GENERAL" ? undefined : service}
        data-placement="QUICK_ASK"
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sun-500 font-semibold text-forest-950 transition hover:bg-sun-300 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Get my price"}
        <ArrowRight className="size-4" aria-hidden />
      </button>
    </form>
  );
}

/** The quick ask in a card, with the full form one link away: the first step on the experience pages. */
export function QuickAskCard({
  journey,
  subject,
  className,
}: {
  journey: string;
  subject: string;
  className?: string;
}) {
  return (
    <div className={cn("rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-6 shadow-[var(--shadow-lift)] sm:p-8", className)}>
      <QuickAsk service="TRIP" journey={journey} subject={subject} />
      <p className="mt-5 text-center text-xs text-[var(--ink-faint)]">
        Prefer to tell us everything at once?{" "}
        <Link href={`/enquire?journey=${journey}&subject=${encodeURIComponent(subject)}`} className="font-semibold text-forest-800 underline underline-offset-2">
          Use the full request form
        </Link>
      </p>
    </div>
  );
}
