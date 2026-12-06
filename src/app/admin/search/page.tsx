import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Panel, StatGrid, StatTile, StatusPill } from "@/components/dashboard/dash-ui";
import { TableShell, Td, Th, Tr } from "@/components/dashboard/data-table";
import { airfareIndexGate, dealsHubGate } from "@/lib/airfare-index";
import { publicBusinessVenueCatalogue } from "@/lib/business-venue-catalogue";
import { listTours } from "@/lib/catalogue";
import { expiredFacts, factDate, FACTS } from "@/lib/facts";
import { routePath } from "@/lib/flight-destinations";
import { GUIDES, resolveGuide } from "@/lib/guides";
import { getRouteEngine } from "@/lib/route-engine";
import { dayLabel } from "@/lib/route-insights";
import { getSite } from "@/lib/settings";
import { tourGate } from "@/lib/tour-gate";
import { venueGate, venuePath } from "@/lib/venue-page";

/**
 * The quality-gate report (search brief §6.4): every generated page, whether
 * it is indexable, and if not, exactly what it is missing. Nothing here
 * changes a page; fix the data and the page follows.
 */

export const dynamic = "force-dynamic";

type Row = { kind: string; path: string; label: string; index: boolean; reasons: string[]; note?: string };

export default async function Page() {
  await requireAdmin();
  const now = new Date();
  const [engine, catalogue, tours, site] = await Promise.all([
    getRouteEngine(),
    publicBusinessVenueCatalogue().catch(() => null),
    listTours().catch(() => []),
    getSite(),
  ]);

  const rows: Row[] = [];
  if (engine.reachable) {
    for (const route of engine.routes.values()) {
      rows.push({
        kind: "Flight route",
        path: routePath(route.place),
        label: `Kigali to ${route.place.city}`,
        index: route.gate.index,
        reasons: route.gate.reasons,
        note: `${route.stats.checks} checks · ${route.gate.words} words · ${Math.round(route.gate.similarity * 100)}% like ${route.gate.closest ?? "—"}${route.stats.lastChecked ? ` · last ${dayLabel(route.stats.lastChecked)}` : ""}`,
      });
    }
    const deals = dealsHubGate(engine.routes);
    rows.push({ kind: "Flights hub", path: "/flights/cheap-flights-from-kigali", label: "Cheap flights from Kigali", ...deals });
    const index = airfareIndexGate(engine.routes);
    rows.push({ kind: "Data", path: "/data/kigali-airfare-index", label: "Kigali Airfare Index", ...index });
  }
  for (const venue of catalogue?.venues ?? []) {
    const gate = venueGate(venue, catalogue!.spaces.filter((s) => s.venue === venue.slug));
    rows.push({ kind: "Venue", path: venuePath(venue.slug), label: venue.name, ...gate });
  }
  for (const tour of tours) {
    const gate = tourGate(tour, site.trust.licence);
    rows.push({ kind: "Tour", path: `/tours/${tour.slug}`, label: tour.name, ...gate });
  }
  for (const guide of GUIDES) {
    const resolved = resolveGuide(guide, now);
    rows.push({
      kind: "Guide",
      path: `/guides/${guide.slug}`,
      label: guide.title,
      index: resolved.index,
      reasons: resolved.missing.map((key) => `fact "${key}" withheld (expired or invalid)`),
    });
  }

  const failing = rows.filter((r) => !r.index);
  const due = expiredFacts(now);

  return (
    <>
      <DashboardHead
        title="Search quality gates"
        lede="Which generated pages Google may index, and what each of the others is missing. Pages that fail are noindex and out of the sitemap until their data passes."
      />
      <StatGrid>
        <StatTile label="Indexable" value={rows.length - failing.length} note={`of ${rows.length} gated pages`} tone="good" />
        <StatTile label="Held back" value={failing.length} tone={failing.length ? "alert" : "good"} />
        <StatTile label="Fare data" value={engine.reachable ? "Read" : "Unreadable"} tone={engine.reachable ? "good" : "alert"} />
        <StatTile label="Facts due for review" value={due.length} note={`of ${FACTS.length}`} tone={due.some((f) => f.critical) ? "alert" : "default"} />
      </StatGrid>

      <Panel title="Gate failures" description="Fix the data each line names; the page becomes indexable on its own." className="mb-6" flush>
        <TableShell>
          <thead>
            <tr>
              <Th>Page</Th>
              <Th>Kind</Th>
              <Th>Status</Th>
              <Th>Missing</Th>
            </tr>
          </thead>
          <tbody>
            {[...failing, ...rows.filter((r) => r.index)].map((row) => (
              <Tr key={`${row.kind}-${row.path}`}>
                <Td>
                  <Link href={row.path} className="font-medium text-lake-700 hover:underline">{row.label}</Link>
                  {row.note ? <span className="block text-xs text-[var(--ink-faint)]">{row.note}</span> : null}
                </Td>
                <Td>{row.kind}</Td>
                <Td>
                  <StatusPill tone={row.index ? "good" : "warn"}>{row.index ? "Indexable" : "Noindex"}</StatusPill>
                </Td>
                <Td>{row.reasons.length ? <ul className="list-disc pl-4">{row.reasons.map((r) => <li key={r}>{r}</li>)}</ul> : "—"}</Td>
              </Tr>
            ))}
          </tbody>
        </TableShell>
      </Panel>

      <Panel title="Facts registry" description="Every Rwanda travel number the site states. A critical fact past its review date is withheld from every page." flush>
        <TableShell>
          <thead>
            <tr>
              <Th>Fact</Th>
              <Th>Source</Th>
              <Th>Checked</Th>
              <Th>Review by</Th>
            </tr>
          </thead>
          <tbody>
            {FACTS.map((fact) => (
              <Tr key={fact.key}>
                <Td>
                  {fact.label}
                  <span className="block text-xs text-[var(--ink-faint)]">{fact.key}{fact.critical ? " · critical" : ""}</span>
                </Td>
                <Td>
                  <a href={fact.sourceUrl} className="text-lake-700 hover:underline">{fact.sourceName}</a>
                </Td>
                <Td>{factDate(fact.verifiedAt)}</Td>
                <Td>
                  <StatusPill tone={due.includes(fact) ? (fact.critical ? "alert" : "warn") : "good"}>{factDate(fact.reviewBy)}</StatusPill>
                </Td>
              </Tr>
            ))}
          </tbody>
        </TableShell>
      </Panel>
    </>
  );
}
