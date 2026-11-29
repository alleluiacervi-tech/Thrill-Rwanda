import Link from "next/link";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Panel, StatGrid, StatTile, StatusPill } from "@/components/dashboard/dash-ui";
import { TableShell, Td, Th, Tr } from "@/components/dashboard/data-table";
import { FxportError, FxportProvider, type FxHistoryBooking, type FxWalletEntry } from "@/lib/fxport/client";
import { fxportConfig } from "@/lib/fxport/config";
import { factorFor } from "@/lib/fxport/mapping";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "FX-Port account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const money = (minor: number, currency: string) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: factorFor(currency) === 1 ? 0 : 2 }).format(minor / factorFor(currency));
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kigali" });
const TONE: Record<string, "good" | "warn" | "alert" | "neutral"> = {
  confirmed: "good", issued: "good", ticketed: "good", awaiting_payment: "warn", pending: "warn", cancelled: "neutral", refunded: "neutral", failed: "alert",
};

/**
 * What FX-Port holds for us, beside what we recorded: the wallet, each flight
 * booking matched to our ticketing file with the cost, the sale and the margin,
 * and every top-up, debit and refund. Read-only.
 */
export default async function FxportAccountPage() {
  await requireAdmin();
  const config = fxportConfig();
  let problem: string | null = config.ok ? null : config.message;
  let balances: { currency: string; availableMinor: number }[] = [];
  let bookings: FxHistoryBooking[] = [];
  let wallet: FxWalletEntry[] = [];
  if (config.ok) {
    const fx = new FxportProvider(config);
    try {
      [balances, bookings, wallet] = await Promise.all([fx.balances(), fx.bookingHistory(), fx.walletHistory()]);
    } catch (error) {
      problem = error instanceof FxportError && [401, 403].includes(error.status) ? "FX-Port refused the key." : "FX-Port did not answer. Try again in a minute.";
    }
  }

  const files = await db.flightTicketing.findMany({
    where: { externalProvider: "FXPORT" },
    select: {
      pnr: true, externalOrderId: true, status: true,
      enquiry: { select: { reference: true, name: true, financialCase: { select: { currency: true, customerChargeMinor: true } } } },
    },
  });
  const fileFor = (b: FxHistoryBooking) => files.find(f =>
    (f.externalOrderId && (f.externalOrderId === b.id || f.externalOrderId === b.pnr)) || (b.pnr && f.pnr === b.pnr) || (b.agentId && b.agentId === f.enquiry.reference));
  const rows = bookings.map(b => {
    const file = fileFor(b);
    const sale = file?.enquiry.financialCase;
    const margin = sale && b.costMinor !== null && sale.currency === b.currency ? sale.customerChargeMinor - b.costMinor : null;
    return { b, file, sale, margin };
  });
  const settled = rows.filter(r => ["confirmed", "issued", "ticketed"].includes(r.b.status));
  const unmatched = rows.filter(r => !r.file && r.b.status !== "failed");
  const recorded = new Set(rows.flatMap(r => (r.file ? [r.file.enquiry.reference] : [])));
  const missing = files.filter(f => f.externalOrderId && ["TICKETING", "ISSUED", "CLOSED"].includes(f.status) && !recorded.has(f.enquiry.reference));
  const marginTotal = settled.reduce((sum, r) => sum + (r.margin ?? 0), 0);
  const marginCurrency = settled.find(r => r.margin !== null)?.b.currency ?? "RWF";

  return (
    <>
      <DashboardHead
        title="FX-Port account"
        lede="Your FX-Port wallet and flight bookings, matched to Thrill Rwanda's ticketing files. Read-only: bookings and refunds are made from each file."
        back={{ href: "/admin/fares", label: "Flight fares" }}
      />
      {problem ? (
        <Panel title="FX-Port is not reachable" className="mb-6"><p className="p-5 text-sm">{problem}</p></Panel>
      ) : null}

      <StatGrid>
        <StatTile label="Wallet" value={balances.length ? balances.map(b => money(b.availableMinor, b.currency)).join(" · ") : "No balance"} note="available to book with" tone={balances.some(b => b.availableMinor > 0) ? "good" : "alert"} />
        <StatTile label="Tickets issued" value={settled.length} note={`of the latest ${bookings.length} FX-Port bookings`} />
        <StatTile label="Margin on issued tickets" value={money(marginTotal, marginCurrency)} note="sale price less FX-Port's debit" tone={marginTotal > 0 ? "good" : "default"} />
        <StatTile label="To reconcile" value={unmatched.length + missing.length} note="bookings without a file, or files without a booking" tone={unmatched.length + missing.length ? "alert" : "good"} />
      </StatGrid>

      {missing.length ? (
        <Panel title="Files FX-Port does not list" description="Our files say a ticket was booked through FX-Port, but FX-Port's latest bookings do not include it. Check the FX-Port dashboard." className="mb-6">
          <ul className="space-y-1 p-5 text-sm">
            {missing.map(f => <li key={f.enquiry.reference}><Link className="font-medium text-lake-700 hover:underline" href={`/admin/ticketing/${f.enquiry.reference}`}>{f.enquiry.reference}</Link> · {f.enquiry.name} · supplier reference {f.externalOrderId}</li>)}
          </ul>
        </Panel>
      ) : null}

      <Panel title="Flight bookings" description="The newest 100 at FX-Port. Cost is what FX-Port debits from the wallet; sale is what the traveller was charged." className="mb-6" flush>
        {rows.length === 0 ? <p className="p-5 text-sm text-[var(--ink-muted)]">No bookings yet.</p> : (
          <TableShell className="rounded-none border-0" dense>
            <thead><tr><Th>Booked</Th><Th>Route</Th><Th>PNR · ticket</Th><Th>Status</Th><Th>Cost</Th><Th>Sale</Th><Th>Margin</Th><Th>Our file</Th></tr></thead>
            <tbody>
              {rows.map(({ b, file, sale, margin }) => (
                <Tr key={b.id}>
                  <Td className="tnum whitespace-nowrap">{when(b.createdAt)}</Td>
                  <Td>{b.route || "—"}<span className="block text-xs text-[var(--ink-muted)]">{b.departs ? b.departs.slice(0, 16).replace("T", " ") : ""}</span></Td>
                  <Td className="tnum">{b.pnr || "—"}<span className="block text-xs text-[var(--ink-muted)]">{b.ticket}</span></Td>
                  <Td><StatusPill tone={TONE[b.status] ?? "neutral"}>{b.status.replaceAll("_", " ")}</StatusPill></Td>
                  <Td className="tnum whitespace-nowrap">{b.costMinor === null ? "—" : money(b.costMinor, b.currency)}</Td>
                  <Td className="tnum whitespace-nowrap">{sale ? money(sale.customerChargeMinor, sale.currency) : "—"}</Td>
                  <Td className={`tnum whitespace-nowrap font-medium ${margin !== null && margin < 0 ? "text-clay-700" : ""}`}>{margin === null ? "—" : money(margin, b.currency)}</Td>
                  <Td>{file ? <Link className="font-medium text-lake-700 hover:underline" href={`/admin/ticketing/${file.enquiry.reference}`}>{file.enquiry.reference}</Link> : <StatusPill tone={b.status === "failed" ? "neutral" : "warn"}>No file</StatusPill>}</Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Panel>

      <Panel title="Wallet movements" description="Top-ups, booking debits and refunds, newest first: the movements FX-Port counts for the balance." flush>
        {wallet.length === 0 ? <p className="p-5 text-sm text-[var(--ink-muted)]">No movements yet.</p> : (
          <TableShell className="rounded-none border-0" dense>
            <thead><tr><Th>When</Th><Th>Movement</Th><Th>Amount</Th><Th>Description</Th></tr></thead>
            <tbody>
              {wallet.map(e => (
                <Tr key={e.id}>
                  <Td className="tnum whitespace-nowrap">{when(e.createdAt)}</Td>
                  <Td><StatusPill tone={e.type === "DEBIT" ? "neutral" : "good"}>{e.type === "CREDIT" ? "Top-up" : e.type === "DEBIT" ? "Debit" : e.type === "REFUND" ? "Refund" : e.type}</StatusPill></Td>
                  <Td className="tnum whitespace-nowrap font-medium">{e.type === "DEBIT" ? "−" : "+"}{money(e.amountMinor, e.currency)}</Td>
                  <Td className="text-sm">{e.description || "—"}</Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </Panel>
    </>
  );
}
