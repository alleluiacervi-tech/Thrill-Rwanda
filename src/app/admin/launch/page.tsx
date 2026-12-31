import { offerContentHash } from "@/lib/operations";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Panel, StatGrid, StatTile, StatusPill } from "@/components/dashboard/dash-ui";
import { TableShell, Td, Th, Tr } from "@/components/dashboard/data-table";
import { OperationsForm } from "@/components/dashboard/operations-form";
import { serviceWord } from "@/lib/enquiry-words";
import { PUBLIC_SERVICES, PUBLIC_MODES } from "@/lib/launch-rules";
const MODE_WORDS: Record<string, string> = {
  HIDDEN: "Hidden from the website",
  ENQUIRY: "On request",
  DIRECT: "Booked and paid online",
};
export default async function Page() {
  await requireAdmin();
  const offers = await db.tour.findMany({
    include: { provider: { select: { status: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const documents = await db.bookingDocument.findMany({
    select: {
      id: true,
      kind: true,
      uploadedAt: true,
      expiresAt: true,
      legalHoldReason:true,
      booking: { select: { reference: true } },
    },
    orderBy: { uploadedAt: "asc" },
    take: 100,
  });
  const [rows, policy, audit] = await Promise.all([
    db.servicePublication.findMany(),
    db.operationsPolicy.findUnique({ where: { id: 1 } }),
    db.operationsAudit.findMany({
      where: { action: { in: ["PUBLICATION", "POLICY", "OFFER_APPROVAL"] } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);
  const direct = rows.filter((r) => r.mode === "DIRECT").length;
  const approved = offers.filter((t) => t.offerApproval).length;
  return (
    <>
      <DashboardHead
        title="What clients can book"
        lede="For each service, choose whether clients book on the website or send a request first. If unsure, keep it on request."
      />
      <StatGrid>
        <StatTile label="Booked online" value={`${direct}/${PUBLIC_SERVICES.length}`} note="the rest are on request" />
        <StatTile label="Trips approved" value={`${approved}/${offers.length}`} tone={approved === offers.length ? "good" : "default"} />
        <StatTile label="Client documents kept" value={documents.length} note="oldest 100 shown" />
        <StatTile label="Collecting documents" value={policy?.documentsEnabled ? "On" : "Off"} tone={policy?.documentsEnabled ? "alert" : "good"} />
      </StatGrid>

      <Panel
        title="Services"
        description="Open a service to change it. Bookings already made are never affected."
        className="mb-6"
      >
        {PUBLIC_SERVICES.map((service) => {
          const r = rows.find((x) => x.service === service);
          const mode = r?.mode ?? "ENQUIRY";
          return (
            <OperationsForm
              key={`${service}-${r?.version}`}
              title={`${serviceWord(service)}: ${(MODE_WORDS[mode] ?? mode).toLowerCase()}`}
              hidden={{ command: "PUBLICATION", service, version: r?.version ?? -1 }}
              fields={[
                {
                  name: "mode",
                  label: "How clients get it",
                  value: mode,
                  options: PUBLIC_MODES.filter((m) => m !== "DIRECT" || ["TRIP", "STAY", "TRANSPORT"].includes(service)).map((value) => ({ value, label: MODE_WORDS[value] })),
                },
                { name: "evidence", label: "Who approved this, and any conditions?", type: "textarea", required: true },
              ]}
            />
          );
        })}
      </Panel>

      <Panel
        title="Support hours and client documents"
        description="What clients read about reaching you, and how long car-hire documents are kept (90 days at most)."
        className="mb-6"
      >
        <OperationsForm
          key={`policy-${policy?.version ?? -1}`}
          title="Change this"
          hidden={{ command: "POLICY", version: policy?.version ?? -1 }}
          fields={[
            { name: "supportHours", label: "Support hours, timezone and days", value: policy?.supportHours, required: true },
            { name: "escalation", label: "Who to contact when a problem is not solved", type: "textarea", value: policy?.escalation, required: true },
            { name: "emergencyNotice", label: "What to do in an emergency or at night", type: "textarea", value: policy?.emergencyNotice, required: true },
            { name: "documentPurpose", label: "Why documents are needed, as the client will read it", type: "textarea", value: policy?.documentPurpose, required: true },
            { name: "documentDays", label: "Days to keep each document (1 to 90)", type: "number", value: String(policy?.documentDays ?? 30), required: true },
            { name: "documentsEnabled", label: "Ask for documents when hiring a car", type: "checkbox", value: String(policy?.documentsEnabled ?? false) },
            { name: "evidence", label: "Who approved this?", type: "textarea", required: true },
          ]}
        />
      </Panel>

      <Panel
        title="Trip approval"
        description="A trip shows on the website once it is complete and approved. Editing a trip means approving it again."
        className="mb-6"
      >
        {offers.length === 0 ? <p className="text-sm text-[var(--ink-muted)]">No offers yet.</p> : null}
        <div className="grid gap-3">
          {offers.map((t) => (
            <div key={t.id} className="rounded-[var(--radius-card)] border border-[var(--line)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-medium">{t.name}</p>
                <div className="flex items-center gap-4">
                  <a className="text-xs font-medium text-lake-700 hover:underline" href={`/admin/listings/tours/${t.id}/edit`}>Open the trip</a>
                  <StatusPill tone={t.offerApproval ? "good" : "warn"}>{t.offerApproval ? "Approved" : "Review needed"}</StatusPill>
                </div>
              </div>
              <OperationsForm
                key={offerContentHash(t)}
                title="Approve this trip"
                hidden={{ command: "OFFER", id: t.id, contentHash: offerContentHash(t) }}
                fields={[{ name: "evidence", label: "What did you check? For example the text, price, photos and supplier", type: "textarea", required: true }]}
              />
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        title="Client documents we are keeping"
        description="After the end date nobody can open them. Deleting removes the file and keeps a note that it existed."
        className="mb-6"
      >
        {documents.length === 0 ? <p className="text-sm text-[var(--ink-muted)]">No documents are retained.</p> : null}
        <div className="grid gap-3">
          {documents.map((d) => (
            <div key={d.id} className="rounded-[var(--radius-card)] border border-[var(--line)] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">
                  <span className="font-mono text-xs">{d.booking.reference}</span> · {d.kind}
                </p>
                <StatusPill tone={d.legalHoldReason ? "warn" : "neutral"}>{d.legalHoldReason ? "Legal hold" : "No hold"}</StatusPill>
              </div>
              <OperationsForm title="Record or release legal hold" hidden={{ command: "DOCUMENT_HOLD", id: d.id }} fields={[{ name: "mode", label: "Hold action", options: [{ value: "HOLD", label: "Hold" }, { value: "RELEASE", label: "Release" }] }, { name: "evidence", label: "Legal authority and reason (20+ characters)", type: "textarea", required: true }]} />
              <OperationsForm title="Delete retained copy" hidden={{ command: "DOCUMENT_DELETE", id: d.id }} fields={[{ name: "evidence", label: "Deletion authority and reason", type: "textarea", required: true }]} />
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Recent approvals" flush>
        {audit.length === 0 ? (
          <p className="p-5 text-sm text-[var(--ink-muted)]">Nothing recorded yet.</p>
        ) : (
          <TableShell className="rounded-none border-0" dense>
            <thead><tr><Th>When</Th><Th>Action</Th><Th>Subject</Th><Th>Evidence</Th></tr></thead>
            <tbody>
              {audit.map((a) => (
                <Tr key={a.id}>
                  <Td className="tnum whitespace-nowrap">{a.createdAt.toISOString().slice(0, 16).replace("T", " ")}</Td>
                  <Td><StatusPill tone="info">{a.action.replaceAll("_", " ").toLowerCase()}</StatusPill></Td>
                  <Td className="font-mono text-xs">{a.entityId}</Td>
                  <Td className="max-w-md break-words text-xs text-[var(--ink-muted)]">{a.evidence}</Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Panel>
    </>
  );
}
