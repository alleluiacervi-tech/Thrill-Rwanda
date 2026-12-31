import { AirlineLogo } from "@/components/booking/flight-marks";
import { AirportFlag } from "@/components/booking/airport-flag";
import { isAirlineCode } from "@/lib/flight-airlines";
import { CaseEmailForm } from "@/components/dashboard/case-email-form";
import { ClientAccessWorkspace } from "@/components/dashboard/client-access-workspace";
import { FinancialWorkspace } from "@/components/dashboard/financial-workspace";
import { QuoteWorkspace } from "@/components/dashboard/quote-workspace";
import { PaymentLinkForm } from "@/components/dashboard/payment-link-form";
import { canFinance } from "@/lib/finance-rules";
import { AIRPORT_TRANSFER_LABEL } from "@/lib/airport-transfer-pricing";
import { BusinessEventForm } from "@/components/dashboard/business-event-form";
import { businessEventSourcing, isBusinessEvent, milestoneKinds, milestoneStatuses, sourcingStatuses } from "@/lib/business-events";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Mail, MessageCircle, Phone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Fold, Monogram, Panel, StatusPill, ViewTabs } from "@/components/dashboard/dash-ui";
import { DashboardHead, EmptyPanel } from "@/components/dashboard/dashboard-shell";
import { TableShell, Td, Th, Tr } from "@/components/dashboard/data-table";
import { Pagination } from "@/components/ui/pagination";
import { TableSearch } from "@/components/dashboard/table-search";
import { SelectFilter } from "@/components/dashboard/select-filter";
import { EnquiryTriageForm } from "@/components/dashboard/enquiry-triage-form";
import { requireEnquiryStaff } from "@/lib/enquiry-access";
import {
  allowedEnquiryTransitions,
  CLOSED,
  ENQUIRY_STATUSES,
  enquiryScope,
  isFinance,
  label,
  SERVICES,
  SOURCES,
} from "@/lib/enquiry-workflow";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";
import { searchTerm } from "@/lib/table-query";
import { flightLegSchema, todayInRwanda } from "@/lib/flight-enquiry-schema";
import { answerLabel, answerText, NEXT_STEP, PATH, pathIndex, serviceWord, sourceWord, stageWord } from "@/lib/enquiry-words";
import { cn } from "@/lib/utils";
import type { Prisma } from "@/generated/prisma/client";
import { ChangeSummary } from "@/components/dashboard/change-summary";

type Params = Record<string, string | string[] | undefined>;
const stamp = (d: Date | null) =>
  d ? d.toLocaleString("en-GB", { timeZone: "Africa/Kigali", dateStyle: "medium", timeStyle: "short" }) : "Not set";
const shortDay = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Africa/Kigali", day: "numeric", month: "short" });
/** Enough of a reference to recognise it; the full one is on the request itself. */
const shortRef = (reference: string) => (reference.length > 14 ? `…${reference.slice(-8)}` : reference);
export async function EnquiryList({
  params,
  base,
}: {
  params: Params;
  base: string;
}) {
  const actor = await requireEnquiryStaff();
  const finance = isFinance(actor);
  const q = searchTerm(params);
  const value = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : "";
  const status = ENQUIRY_STATUSES.find((s) => s === value("status"));
  /* The list opens on the work still to do. Searching or picking a stage looks everywhere. */
  const view = value("view");
  const narrowed = Boolean(q || status || value("due"));
  const openOnly = view !== "all" && view !== "closed" && !narrowed;
  const where: Prisma.EnquiryWhereInput = {
    AND: [
      enquiryScope(actor),
      ...(q
        ? [
            {
              OR: (finance
                ? ["reference"]
                : ["reference", "name", "phone", "email"]
              ).map((k) => ({ [k]: { contains: q, mode: "insensitive" } })),
            },
          ]
        : []),
      ...(status ? [{ status }] : []),
      ...(SERVICES.includes(value("service") as (typeof SERVICES)[number])
        ? [{ service: value("service") }]
        : []),
      ...(SOURCES.includes(value("source") as (typeof SOURCES)[number])
        ? [{ source: value("source") }]
        : []),
      ...(value("owner") === "mine"
        ? [{ ownerId: actor.id }]
        : value("owner") === "unassigned"
          ? [{ ownerId: null }]
          : []),
      ...(value("due") === "overdue"
        ? [{ nextFollowUp: { lt: new Date() }, status: { notIn: CLOSED } }]
        : []),
      ...(view === "closed" ? [{ status: { in: CLOSED } }] : openOnly ? [{ status: { notIn: CLOSED } }] : []),
    ],
  };
  const scope = enquiryScope(actor);
  const [matching, openCount, newCount, overdueCount, unassignedCount, mineCount] = await Promise.all([
    db.enquiry.count({ where }),
    db.enquiry.count({ where: { AND: [scope, { status: { notIn: CLOSED } }] } }),
    db.enquiry.count({ where: { AND: [scope, { status: "NEW" }] } }),
    db.enquiry.count({
      where: { AND: [scope, { nextFollowUp: { lt: new Date() }, status: { notIn: CLOSED } }] },
    }),
    db.enquiry.count({
      where: { AND: [scope, { ownerId: null, status: { notIn: CLOSED } }] },
    }),
    db.enquiry.count({
      where: { AND: [scope, { ownerId: actor.id, status: { notIn: CLOSED } }] },
    }),
  ]);
  const page = paginate(params, matching);
  const rows = await db.enquiry.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: page.skip,
    take: page.take,
    select: {
      reference: true,
      name: !finance,
      status: true,
      service: true,
      source: true,
      nextFollowUp: true,
      createdAt: true,
      owner: { select: { fullName: true } },
    },
  });
  const now = new Date().getTime();
  const extra = Boolean(value("service") || value("source") || (status && status !== "NEW"));
  const filtered = Boolean(narrowed || extra || value("owner") || view);
  const tabs = [
    { label: "To do", href: base, count: openCount, active: openOnly && !value("owner") },
    { label: "New", href: `${base}?status=NEW`, count: newCount, active: status === "NEW", alert: true },
    { label: "Follow up now", href: `${base}?due=overdue`, count: overdueCount, active: value("due") === "overdue", alert: true },
    ...(finance
      ? []
      : [
          { label: "Mine", href: `${base}?owner=mine`, count: mineCount, active: value("owner") === "mine" },
          { label: "Nobody assigned", href: `${base}?owner=unassigned`, count: unassignedCount, active: value("owner") === "unassigned" },
        ]),
    { label: "Closed", href: `${base}?view=closed`, active: view === "closed" },
    { label: "All", href: `${base}?view=all`, active: view === "all" },
  ];
  const select = (param: string, all: string, options: readonly { value: string; label: string }[]) => (
    <SelectFilter
      className="w-40"
      pathname={base}
      param={param}
      label={all}
      options={[{ value: "", label: all }, ...options]}
    />
  );
  return (
    <>
      <DashboardHead
        title="Requests"
        lede={
          finance
            ? "Requests that have reached payment. Contact and travel details are hidden from finance."
            : "Everyone who has asked us for something. Open a request to reply, quote or set a reminder."
        }
        action={
          !finance ? (
            <Button href={`${base}/new`} variant="accent">
              <Plus className="size-4" aria-hidden />
              New request
            </Button>
          ) : undefined
        }
      />
      <ViewTabs tabs={tabs} label="Which requests to show" />
      <div className="mb-4 flex flex-wrap items-start gap-3">
        <TableSearch
          className="w-full sm:w-80"
          pathname={base}
          placeholder={finance ? "Search by reference" : "Search by name, phone or email"}
        />
        <details open={extra} className="group/more min-w-0 [&>summary::-webkit-details-marker]:hidden">
          <summary className="flex h-10 cursor-pointer list-none items-center rounded-lg px-3 text-sm font-medium text-lake-700 hover:underline">
            More filters
          </summary>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {select("status", "Any stage", ENQUIRY_STATUSES.map((s) => ({ value: s, label: stageWord(s) })))}
            {select("service", "Any service", SERVICES.map((s) => ({ value: s, label: serviceWord(s) })))}
            {select("source", "Came from anywhere", SOURCES.map((s) => ({ value: s, label: sourceWord(s) })))}
          </div>
        </details>
        {filtered ? (
          <Link href={base} className="flex h-10 items-center px-2 text-sm font-medium text-lake-700 hover:underline">
            Clear
          </Link>
        ) : null}
      </div>
      {rows.length ? (
        <TableShell>
          <thead>
            <tr>
              <Th>{finance ? "Reference" : "Client"}</Th>
              <Th>Asked about</Th>
              <Th>Stage</Th>
              <Th>Looked after by</Th>
              <Th>Follow up</Th>
              <Th>Received</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const overdue =
                row.nextFollowUp !== null && row.nextFollowUp.getTime() < now && !CLOSED.includes(row.status);
              return (
                <Tr key={row.reference} className="relative cursor-pointer">
                  <Td className="max-w-[17rem]">
                    <Link className="flex items-center gap-3 after:absolute after:inset-0" href={`${base}/${row.reference}`}>
                      {finance ? null : <Monogram name={row.name ?? ""} />}
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{finance ? row.reference : row.name}</span>
                        <span className="block text-2xs text-[var(--ink-faint)]">{sourceWord(row.source)}</span>
                      </span>
                    </Link>
                  </Td>
                  <Td className="whitespace-nowrap">{serviceWord(row.service)}</Td>
                  <Td>
                    <StatusPill tone={statusTone(row.status)}>{stageWord(row.status)}</StatusPill>
                  </Td>
                  <Td className="max-w-[11rem] truncate">
                    {row.owner?.fullName ?? <span className="text-[var(--ink-faint)]">Nobody yet</span>}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {row.nextFollowUp ? (
                      <span className={overdue ? "font-medium text-clay-700" : ""}>
                        {shortDay(row.nextFollowUp)}
                        {overdue ? ", late" : ""}
                      </span>
                    ) : (
                      <span className="text-[var(--ink-faint)]">No reminder</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">
                    <span className="block">{shortDay(row.createdAt)}</span>
                    {finance ? null : (
                      <span className="tnum block text-2xs text-[var(--ink-faint)]" title={row.reference}>
                        {shortRef(row.reference)}
                      </span>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </TableShell>
      ) : (
        <EmptyPanel
          title={filtered ? "No requests here" : "Nothing to do right now"}
          body={filtered ? "Try another tab, or search for part of the name or phone number." : "New requests from the website, WhatsApp and phone will appear here."}
          action={filtered ? <Button href={`${base}?view=all`} variant="quiet">Show all requests</Button> : undefined}
        />
      )}
      <Pagination page={page} pathname={base} params={params} label="requests" />
    </>
  );
}
const statusTone = (s: string): "neutral" | "good" | "warn" | "alert" | "info" =>
  s === "NEW" ? "alert"
  : ["CONFIRMED", "COMPLETED"].includes(s) ? "good"
  : ["QUOTE_SENT", "AWAITING_PAYMENT", "PARTNER_PROCESSING"].includes(s) ? "info"
  : s === "NEEDS_INFORMATION" ? "warn"
  : "neutral";
export async function EnquiryDetail({
  reference,
  base,
}: {
  reference: string;
  base: string;
}) {
  const actor = await requireEnquiryStaff();
  const finance = isFinance(actor);
  const row = await db.enquiry.findFirst({
    where: { reference, ...enquiryScope(actor) },
    include: {
      owner: { select: { fullName: true } },
      activities: {
        where: finance
          ? { kind: { in: ["FINANCE_MILESTONE", "FINANCE"] } }
          : {},
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { actor: { select: { fullName: true } } },
      },
    },
  });
  if (!row) notFound();
  const emailJobIds = row.activities.flatMap(activity => {
    const changes = activity.changes as { notificationId?: string } | null;
    return activity.kind === "EMAIL_QUEUED" && changes?.notificationId ? [changes.notificationId] : [];
  });
  const caseEmails = emailJobIds.length ? await db.notificationJob.findMany({
    where: { id: { in: emailJobIds }, enquiryId: row.id, kind: "STAFF_EMAIL" },
    select: { id: true, status: true, lastError: true },
  }) : [];
  // People named in the timeline's changes (owner changes), shown by name.
  const peopleIds = [
    ...new Set(
      row.activities.flatMap((a) =>
        JSON.stringify(a.changes ?? {}).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) ?? [],
      ),
    ),
  ];
  const people = Object.fromEntries(
    (peopleIds.length
      ? await db.user.findMany({ where: { id: { in: peopleIds } }, select: { id: true, fullName: true } })
      : []
    ).map((u) => [u.id, u.fullName ?? "a team member"]),
  );
  const owners =
    actor.role === "ADMIN"
      ? await db.user.findMany({
          where: {
            isActive: true,
            OR: [
              { role: "ADMIN" },
              { staffRole: { in: ["SALES", "OPERATIONS"] } },
            ],
          },
          select: { id: true, fullName: true },
        })
      : [];
  const history = finance
    ? []
    : await db.enquiry.findMany({
        where: {
          AND: [
            enquiryScope(actor),
            { contactKey: row.contactKey, id: { not: row.id } },
          ],
        },
        select: { reference: true, service: true, status: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
  const details = row.details as Record<string, unknown>;
  const flightLegs = row.service === "FLIGHT" && details.tripType === "MULTI_CITY"
    ? [details, ...(Array.isArray(details.additionalLegs) ? details.additionalLegs : [])].flatMap(value => {
        const parsed = flightLegSchema.safeParse(value);
        return parsed.success ? [parsed.data] : [];
      }) : [];
  const businessEvent = !finance && isBusinessEvent(details);
  const paymentLink = canFinance(actor)
    ? await db.quoteAcceptance.findUnique({
        where: { enquiryId: row.id },
        select: { quote: { select: { currency: true, financialCase: { select: { paymentInvoice: { select: { link: true } } } } } } },
      })
    : null;
  const placeUrl = row.service === "TRANSPORT" && typeof details.transferPlaceId === "string"
    ? `https://www.google.com/maps/search/?${new URLSearchParams({
        api: "1",
        query: String(details.pickup === AIRPORT_TRANSFER_LABEL ? details.dropoff : details.pickup),
        query_place_id: details.transferPlaceId,
      })}`
    : undefined;
  const sourcing = businessEvent ? await businessEventSourcing(row.id) : [];
  const today = businessEvent ? todayInRwanda() : "";
  const phoneDigits = (row.phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  const message = typeof details.message === "string" ? details.message : "";
  const hidden = new Set([
    "name", "phone", "email", "replyChannel", "transferPlaceId", "nonstopOnly", "preferredAirline", "message", "service",
    ...(flightLegs.length ? ["origin", "destination", "departureDate", "tripType", "returnDate", "additionalLegs"] : []),
  ]);
  const answers = [
    ["Phone or WhatsApp", row.phone],
    ["Email", row.email ?? ""],
    ["Wants a reply by", row.replyChannel === "WHATSAPP" ? "WhatsApp" : label(row.replyChannel)],
    ["Came from", sourceWord(row.source)],
    ...(details.nonstopOnly === true ? [["Flight preference", "Direct flights only"]] : []),
    ...Object.entries(details)
      .filter(([key]) => !hidden.has(key))
      .map(([key, value]) => [answerLabel(key), answerText(key, value)]),
  ].filter(([, text]) => text);
  const transitions = allowedEnquiryTransitions(actor, row.status).filter(
    (status) => !["QUOTE_SENT", "AWAITING_PAYMENT", "PARTNER_PROCESSING", "CONFIRMED", "COMPLETED", "REFUNDED"].includes(status),
  );
  const triage = finance && !transitions.length ? null : (
    <aside className="min-w-0 xl:sticky xl:top-20 xl:row-span-2">
      <EnquiryTriageForm
        key={row.version}
        reference={row.reference}
        version={row.version}
        status={row.status}
        ownerId={row.ownerId}
        actorId={actor.id}
        admin={actor.role === "ADMIN"}
        finance={finance}
        followUp={
          row.nextFollowUp
            ? new Date(row.nextFollowUp.getTime() + 7200000)
                .toISOString()
                .slice(0, 16)
            : ""
        }
        owners={owners}
        transitions={transitions}
      />
    </aside>
  );
  return (
    <>
      <DashboardHead
        back={{ href: base, label: "All requests" }}
        title={finance ? `${serviceWord(row.service)} request` : row.name}
        lede={`${businessEvent ? "Thrill Events & Business" : `${serviceWord(row.service)} request`}, received ${stamp(row.createdAt)}. Reference ${row.reference}`}
        action={
          <div className="flex flex-wrap gap-2">
            {!finance && phoneDigits ? (
              <>
                <Button href={`https://wa.me/${phoneDigits}`} variant="accent" target="_blank" rel="noreferrer">
                  <MessageCircle className="size-4" aria-hidden />
                  WhatsApp
                </Button>
                <Button href={`tel:${row.phone.replace(/[^\d+]/g, "")}`} variant="quiet">
                  <Phone className="size-4" aria-hidden />
                  Call
                </Button>
              </>
            ) : null}
            {!finance && row.email ? (
              <Button href={`mailto:${row.email}`} variant="quiet">
                <Mail className="size-4" aria-hidden />
                Email
              </Button>
            ) : null}
            {row.service === "FLIGHT" ? (
              <Button href={`${base.replace("enquiries", "ticketing")}/${row.reference}`} variant="quiet">
                Flight ticket file
              </Button>
            ) : null}
          </div>
        }
      />
      <Progress status={row.status} />
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:grid-rows-[auto_1fr]">
      {!finance && (
        <div className="min-w-0">
          <Panel title="What they asked for">
            {message ? <p className="mb-5 max-w-[65ch] whitespace-pre-wrap break-words leading-relaxed">{message}</p> : null}
            {flightLegs.length > 0 && (
              <ol className="mb-5 grid gap-2 text-sm">
                {flightLegs.map((leg, i) => (
                  <li key={i}>
                    <AirportFlag value={leg.origin} /> {leg.origin} → <AirportFlag value={leg.destination} /> {leg.destination}, {answerText("departureDate", leg.departureDate)}
                  </li>
                ))}
              </ol>
            )}
            <dl className="grid gap-x-8 sm:grid-cols-2">
              {answers.map(([key, text]) => (
                <div key={key} className="min-w-0 border-t border-[var(--line)] py-3">
                  <dt className="text-xs text-[var(--ink-muted)]">{key}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium">{text}</dd>
                </div>
              ))}
              {row.service === "FLIGHT" && isAirlineCode(details.preferredAirline) && (
                <div className="border-t border-[var(--line)] py-3">
                  <dt className="text-xs text-[var(--ink-muted)]">Preferred airline</dt>
                  <dd className="mt-1"><AirlineLogo code={details.preferredAirline} /></dd>
                </div>
              )}
              {placeUrl ? (
                <div className="border-t border-[var(--line)] py-3">
                  <dt className="text-xs text-[var(--ink-muted)]">Place on the map</dt>
                  <dd className="mt-0.5 text-sm">
                    <a href={placeUrl} target="_blank" rel="noreferrer" className="font-medium text-lake-700 hover:underline">Open in Google Maps</a>
                  </dd>
                </div>
              ) : null}
            </dl>
            {history.length ? (
              <div className="border-t border-[var(--line)] pt-4">
                <h3 className="text-sm font-semibold">Other requests from the same phone or email</h3>
                <ul className="mt-2 grid gap-1 text-sm">
                  {history.map((h) => (
                    <li key={h.reference}>
                      <Link className="text-lake-700 hover:underline" href={`${base}/${h.reference}`}>
                        {serviceWord(h.service)}, {shortDay(h.createdAt)}
                      </Link>
                      <span className="text-[var(--ink-muted)]"> · {stageWord(h.status)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Panel>
        </div>
      )}
      {triage}
      <div className={cn("grid min-w-0 gap-6", finance && "xl:col-span-2")}>
      {businessEvent && (
        <Panel title="Venues and event steps">
          <div className="space-y-4">
          {sourcing.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {sourcing.map((entry) => {
                const option = entry.changes as {
                  venue: string;
                  hall?: string;
                  status: string;
                  holdUntil: string;
                  layout?: string;
                  capacity?: number;
                  facilities?: string;
                };
                const expired = option.status === "HELD" && option.holdUntil < today;
                return (
                  <li key={entry.id} className="rounded-xl border border-[var(--line)] p-4">
                    <h3 className="text-lg">{[option.venue, option.hall].filter(Boolean).join(" · ")}</h3>
                    <p>{expired ? "Hold expired" : label(option.status)} · checked {stamp(entry.createdAt)}</p>
                    {option.holdUntil && <p>Hold deadline · {option.holdUntil}</p>}
                    {(option.layout || option.capacity) && (
                      <p>{[option.layout, option.capacity && `${option.capacity} attendees`].filter(Boolean).join(" · ")}</p>
                    )}
                    {option.facilities && <p className="whitespace-pre-wrap break-words">{option.facilities}</p>}
                    <p className="mt-2 whitespace-pre-wrap break-words">{entry.body}</p>
                  </li>
                );
              })}
            </ul>
          )}
          {!CLOSED.includes(row.status) && (actor.role === "ADMIN" || row.ownerId === actor.id) && (
            <div className="grid gap-4 lg:grid-cols-2">
              <BusinessEventForm key={`source-${row.version}`} reference={row.reference} version={row.version} command="SOURCE" statuses={sourcingStatuses} />
              <BusinessEventForm key={`milestone-${row.version}`} reference={row.reference} version={row.version} command="MILESTONE" statuses={milestoneStatuses} milestones={milestoneKinds} />
            </div>
          )}
          <p>For the written proposal, include supplier-checked options, layout and capacity, itemized costs, inclusions and exclusions, hold deadlines, deposit and cancellation terms.</p>
          </div>
        </Panel>
      )}
      {!finance && row.email && row.replyChannel === "EMAIL" && (actor.role === "ADMIN" || row.ownerId === actor.id) && (
        <CaseEmailForm reference={row.reference} version={row.version} email={row.email} />
      )}
      {!finance && <QuoteWorkspace enquiry={row} actor={actor} base={base} businessEvent={businessEvent} />}
      {!finance && <ClientAccessWorkspace reference={row.reference} />}
      <FinancialWorkspace enquiry={row} actor={actor} />
      {paymentLink ? (
        <PaymentLinkForm
          reference={row.reference}
          currency={paymentLink.quote.currency}
          expires={paymentLink.quote.financialCase?.paymentInvoice?.link?.expiresAt?.toLocaleString("en-GB", { timeZone: "Africa/Kigali" })}
          revoked={!!paymentLink.quote.financialCase?.paymentInvoice?.link?.revokedAt}
        />
      ) : null}
      {!finance && (
        <Fold title="Permission to contact them" description={`Given ${stamp(row.createdAt)}`}>
          <p className="max-w-[65ch] text-sm">{row.consentText}</p>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Wording {row.consentVersion}, privacy policy version {row.privacyVersion || "0 (draft)"}
          </p>
        </Fold>
      )}
      <Panel title="What has happened so far" description="Kept as a permanent record. The newest is first.">
        {row.activities.length ? (
          <ol className="divide-y divide-[var(--line)]">
            {row.activities.map((a) => {
              const message = a.kind === "EMAIL_QUEUED" ? a.changes as { subject: string; notificationId: string } : null;
              const job = message && caseEmails.find(email => email.id === message.notificationId);
              return (
                <li key={a.id} className="py-4 first:pt-0 last:pb-0">
                  <p className="text-sm">
                    <span className="font-medium">{a.actor.fullName}</span>
                    <span className="text-[var(--ink-muted)]"> · {ACTIVITY_WORDS[a.kind] ?? label(a.kind)} · {stamp(a.createdAt)}</span>
                  </p>
                  {message && <p className="mt-1 text-sm font-medium">{message.subject}</p>}
                  {job && <p className="text-sm">{job.status === "SENT" ? "Sent" : job.status === "FAILED" || job.status === "BLOCKED" ? "Not sent" : "On its way"}{job.lastError && `: ${label(job.lastError)}`}</p>}
                  {a.body && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{a.body}</p>}
                  {!message && <ChangeSummary changes={a.changes} names={people} />}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-sm text-[var(--ink-muted)]">Nothing yet. Notes, quotes and stage changes will appear here.</p>
        )}
      </Panel>
      </div>
      </div>
    </>
  );
}

const ACTIVITY_WORDS: Record<string, string> = {
  EMAIL_QUEUED: "Email to the client",
  TRIAGE: "Update",
  QUOTE_ISSUED: "Quote sent",
  QUOTE_ACCEPTED: "Quote accepted",
  FULFILMENT: "Supplier confirmation",
  FINANCE: "Payments and costs",
  FINANCE_MILESTONE: "Payment stage",
};

/** Where the request is on its way to a finished trip, and what to do next. */
function Progress({ status }: { status: string }) {
  const at = pathIndex(status);
  return (
    <section aria-label="Progress" className="mb-6 rounded-[var(--radius-card)] border border-[var(--line)] bg-[var(--paper-raised)] p-5">
      {at >= 0 ? (
        <ol className="grid grid-cols-7 gap-1.5">
          {PATH.map((step, i) => (
            <li key={step} aria-current={i === at ? "step" : undefined} className="min-w-0">
              <span className={cn("block h-1.5 rounded-full", i < at ? "bg-forest-600" : i === at ? "bg-sun-500" : "bg-[var(--paper-sunken)]")} />
              <span
                className={cn(
                  "mt-2 hidden items-center gap-1 text-xs lg:flex",
                  i === at ? "font-semibold text-[var(--ink)]" : "text-[var(--ink-muted)]",
                )}
              >
                {i < at ? <Check className="size-3.5 shrink-0 text-forest-600" aria-label="Done" /> : null}
                {stageWord(i === at ? status : step)}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      <p className={cn("text-sm", at >= 0 && "mt-4")}>
        <span className="font-semibold">{stageWord(status)}.</span> {NEXT_STEP[status]}
      </p>
    </section>
  );
}
