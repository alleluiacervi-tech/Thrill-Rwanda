"use client";

import { Check, CircleAlert, Clock, CreditCard, ExternalLink, LockKeyhole, RefreshCw, Smartphone } from "lucide-react";
import { LocalPrice } from "@/components/currency/local-price";
import { toMajor } from "@/lib/currency/display";
import { COLLECTION_METHOD_LABEL, paymentStatusLabel, type CollectionMethod } from "@/lib/collections/rules";
import { useCollection, type CheckoutData } from "./collection-checkout";
import c from "./flight-checkout.module.css";
import s from "./flight-payment.module.css";
import { track } from "@/lib/track";

const METHOD_NOTE: Record<CollectionMethod, string> = {
  MOMO: "You approve it on your phone",
  AIRTEL_MONEY: "You approve it on your phone",
  CARD: "On UrubutoPay's secure card page",
};
const BAD = ["FAILED", "CANCELLED", "EXPIRED", "RECONCILIATION_REQUIRED", "DISPUTED"];

/** How to pay for the flight, and where the payment stands once it has started. */
export function FlightPaymentForm({ data, token, phone: deskPhone, phoneHref }: { data: CheckoutData; token: string; phone: string; phoneHref: string }) {
  const { attempt, open, method, choose, phone, setPhone, state, action, pending, checkRef, money, identity } = useCollection(data, token);
  const chosen = method && data.methods.includes(method) ? method : data.methods[0];
  const paidInFull = data.paidMinor >= data.totalMinor;
  const tone = attempt?.status === "SUCCESSFUL" ? "good" : attempt && BAD.includes(attempt.status) ? "bad" : undefined;

  return (
    <section className={c.card} aria-labelledby="pay-heading">
      {data.testing ? <span className={s.testing}>Testing environment</span> : null}
      <header className={s.head}>
        <h2 id="pay-heading">{paidInFull ? "Payment received" : "How would you like to pay?"}</h2>
        {!paidInFull && data.amountMinor > 0 ? <p>Due now <strong><LocalPrice amount={toMajor(data.amountMinor, data.currency)} currency={data.currency} label={money(data.amountMinor)} mode="about" /></strong></p> : null}
      </header>

      {attempt ? (
        <div className={s.status} data-tone={tone} role="status">
          <span className={s.statusIcon}>{tone === "good" ? <Check aria-hidden /> : tone === "bad" ? <CircleAlert aria-hidden /> : <Clock aria-hidden />}</span>
          <h3>{paymentStatusLabel[attempt.status] ?? "Payment record"}</h3>
          <p>{money(attempt.amountMinor)} by {COLLECTION_METHOD_LABEL[attempt.method as CollectionMethod] ?? attempt.method}</p>
          {open && attempt.method !== "CARD" && attempt.status === "REQUIRES_ACTION" ? (
            <p>Check your phone for the payment prompt and approve it with your PIN. This page updates on its own.</p>
          ) : null}
          {attempt.status === "SUCCESSFUL" ? <p>The flight desk now issues your ticket and emails your e-ticket. You don&apos;t need to do anything else.</p> : null}
          {attempt.status === "RECONCILIATION_REQUIRED" || attempt.status === "DISPUTED" ? (
            <p>Call the desk with your reference before paying again, so you are not charged twice.</p>
          ) : null}
          {open ? (
            <div className={s.statusActions}>
              {attempt.hostedUrl ? <a href={attempt.hostedUrl} className={s.primary}>Open the secure card page <ExternalLink aria-hidden /></a> : null}
              <form action={action}>
                {identity}
                <button ref={checkRef} className={s.outline} type="submit" name="command" value="check" disabled={pending}>
                  <RefreshCw aria-hidden /> {pending ? "Checking…" : "Check payment status"}
                </button>
              </form>
            </div>
          ) : null}
        </div>
      ) : null}

      {data.existingPaymentUnderReview ? <p className={s.message}>Our finance team is checking an earlier payment for this booking. Call the desk before paying again.</p> : null}

      {data.methods.length && !open ? (
        <form
          action={action}
          onSubmit={() => track("flight_payment_start", { method: chosen ?? "" })}
          onReset={(event) => event.preventDefault()}
          className={s.form}
        >
          {identity}
          <input type="hidden" name="expectedMinor" value={data.amountMinor} />
          <fieldset disabled={pending}>
            <legend className="sr-only">Payment method</legend>
            <div className={s.methods}>
              {data.methods.map((option) => {
                const Icon = option === "CARD" ? CreditCard : Smartphone;
                return (
                  <label key={option} className={s.method}>
                    <input type="radio" name="method" value={option} checked={chosen === option} onChange={() => choose(option)} />
                    <span className={s.methodIcon}><Icon aria-hidden /></span>
                    <b>{COLLECTION_METHOD_LABEL[option]}</b>
                    <small>{METHOD_NOTE[option]}</small>
                    <Check className={s.tick} aria-hidden />
                  </label>
                );
              })}
            </div>
            <div className={s.fields}>
              <label>
                <span>{chosen === "CARD" ? "Phone number" : "Mobile money number"} <small>{chosen === "CARD" ? "with your country code" : "we send the prompt here"}</small></span>
                <input name="phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+250 7XX XXX XXX" autoComplete="tel" maxLength={32} required />
              </label>
              <label>
                <span>Email <small>for the receipt</small></span>
                <input name="email" type="email" autoComplete="email" maxLength={254} required />
              </label>
            </div>
          </fieldset>
          <button type="submit" className={s.pay} disabled={pending}>
            <LockKeyhole aria-hidden /> {pending ? "Opening payment…" : `Pay ${money(data.amountMinor)}`}
          </button>
          <p className={s.secure}>
            <LockKeyhole aria-hidden />
            <span>Card details are typed on UrubutoPay&apos;s secure page, never on ours. Mobile money is approved on your own phone.</span>
          </p>
        </form>
      ) : null}

      {state.message ? <p role={state.error ? "alert" : "status"} className={s.message}>{state.message}</p> : null}

      {data.bank ? (
        <details className={s.bank}>
          <summary>Pay by bank transfer instead</summary>
          <p>{data.bank.name}. Outstanding {money(data.totalMinor - data.paidMinor)}.</p>
          <p>{data.bank.instructions}</p>
          <p>Use {data.reference} as the transfer reference. If you send a transfer, tell the desk before paying another way.</p>
        </details>
      ) : null}

      {!data.methods.length && !data.bank && !open && !paidInFull && !data.existingPaymentUnderReview ? (
        <p className={s.message}>Online payment isn&apos;t open for this booking right now. Call the desk on <a href={phoneHref} className="underline">{deskPhone}</a> and they&apos;ll tell you how to pay.</p>
      ) : null}
    </section>
  );
}
