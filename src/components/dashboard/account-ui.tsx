import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { BookingStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

/**
 * The parts My account is assembled from. Travellers see the same language as
 * the public site: photographs, light headings and hairlines, not the boxed
 * panels the desk and providers work in (dashboard-shell.tsx).
 */

export function AccountHead({
  title,
  lede,
  action,
  back,
}: {
  title: React.ReactNode;
  lede?: React.ReactNode;
  action?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-10 lg:mb-14">
      {back ? (
        <Link
          href={back.href}
          className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between sm:gap-12">
        <div className="min-w-0">
          <h1 className="max-w-[22ch] text-display-sm">{title}</h1>
          {lede ? <p className="mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-[var(--ink-muted)]">{lede}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}

/** A heading and what it holds, separated by space and one rule. */
export function AccountSection({
  title,
  lede,
  action,
  children,
  className,
}: {
  title: string;
  lede?: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mt-14 first:mt-0", className)}>
      <div className="flex items-baseline justify-between gap-6 border-b border-[var(--line-strong)] pb-4">
        <h2 className="text-2xl sm:text-[1.75rem]">{title}</h2>
        {action}
      </div>
      {lede ? <p className="max-w-prose pt-5 leading-relaxed text-[var(--ink-muted)]">{lede}</p> : null}
      {children}
    </section>
  );
}

/** Label and value rows. Values wrap: a provider's name is never cut short. */
export function Facts({ rows, className }: { rows: { label: string; value: React.ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-[var(--line)]", className)}>
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4 py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
          <dt className="text-[var(--ink-muted)]">{r.label}</dt>
          <dd className="tnum break-words">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Nothing here yet: say what will be, and where to start. */
export function AccountEmpty({ title, body, action }: { title: string; body: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="border-t border-[var(--line-strong)] pt-8">
      <h2 className="text-2xl sm:text-[1.75rem]">{title}</h2>
      <p className="mt-3 max-w-lg leading-relaxed text-[var(--ink-muted)]">{body}</p>
      {action ? <div className="mt-7 flex flex-wrap gap-3">{action}</div> : null}
    </div>
  );
}

/** The listing's photo, or a quiet field of colour where there is none (transfers, withdrawn listings). */
export function SubjectPhoto({
  image,
  alt = "",
  sizes,
  priority,
  className,
}: {
  image?: string;
  alt?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-forest-900", className)}>
      {image ? <Image src={image} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" /> : null}
    </div>
  );
}

/** Where a booking stands, said to the traveller. Only what the status proves. */
export const BOOKING_NOTE: Record<BookingStatus, string> = {
  PENDING: "Your dates are held. We're waiting for the provider to confirm.",
  AWAITING_PAYMENT: "We're waiting for your payment.",
  PAID: "We have your payment. We're waiting for the provider to confirm.",
  CONFIRMED: "Confirmed by the provider.",
  REJECTED: "The provider couldn't take this booking.",
  CANCELLED: "This booking was cancelled.",
  COMPLETED: "This one is done. We hope you enjoyed it.",
};

export type BookingRow = {
  reference: string;
  title: string;
  image?: string;
  dates: string;
  party: string;
  status: string;
  total: string;
};

export function BookingRows({ rows }: { rows: BookingRow[] }) {
  return (
    <ul className="divide-y divide-[var(--line)]">
      {rows.map((b) => (
        <li key={b.reference}>
          <Link href={`/account/bookings/${b.reference}`} className="group flex items-center gap-4 py-5 sm:gap-7">
            <SubjectPhoto image={b.image} sizes="(min-width: 640px) 160px, 96px" className="size-24 shrink-0 sm:h-28 sm:w-40" />
            <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-8">
              <div className="min-w-0 flex-1">
                <h3 className="text-lg leading-snug underline-offset-4 group-hover:underline sm:text-xl">{b.title}</h3>
                <p className="tnum mt-1 text-sm text-[var(--ink-muted)]">
                  {b.dates}, {b.party}
                </p>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 text-sm sm:mt-0 sm:block sm:shrink-0 sm:text-right">
                <p className="font-semibold">{b.status}</p>
                <p className="tnum text-[var(--ink-muted)] sm:mt-1">{b.total}</p>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export type RequestRow = { reference: string; title: string; sent: string; label: string; waitingOnYou: boolean };

export function RequestRows({ rows }: { rows: RequestRow[] }) {
  return (
    <ul className="divide-y divide-[var(--line)]">
      {rows.map((r) => (
        <li key={r.reference}>
          <Link
            href={`/account/enquiries/${r.reference}`}
            className="group flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8"
          >
            <div className="min-w-0">
              <h3 className="text-lg leading-snug underline-offset-4 group-hover:underline sm:text-xl">{r.title}</h3>
              <p className="tnum mt-1 break-words text-sm text-[var(--ink-muted)]">
                Sent {r.sent}. Reference {r.reference}
              </p>
            </div>
            <p className="flex shrink-0 items-center gap-2.5 text-sm font-semibold">
              {r.waitingOnYou ? <span className="bg-sun-500 px-2 py-0.5 text-forest-950">Your turn</span> : null}
              {r.label}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
