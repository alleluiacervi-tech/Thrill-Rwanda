import Link from "next/link";
import { Plus } from "lucide-react";
import { deleteLetter, removeSubscriber } from "@/app/actions/newsletter-desk";
import { ActionButton } from "@/components/dashboard/action-button";
import { Panel, StatGrid, StatTile, StatusPill } from "@/components/dashboard/dash-ui";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { TableShell, Td, Th, Tr } from "@/components/dashboard/data-table";
import { TableSearch } from "@/components/dashboard/table-search";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { blogDate } from "@/lib/blog";
import { db } from "@/lib/db";
import { ACTIVE } from "@/lib/newsletter";
import { paginate } from "@/lib/pagination";
import { requireAdmin } from "@/lib/session";
import { searchTerm } from "@/lib/table-query";

export const metadata = { title: "Newsletter", robots: { index: false, follow: false } };

export default async function AdminNewsletterPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin("/admin/newsletter");
  const params = await searchParams;
  const q = searchTerm(params);
  const where = q ? { email: { contains: q, mode: "insensitive" as const } } : {};
  const [active, waiting, left, matching, letters] = await Promise.all([
    db.newsletterSubscriber.count({ where: ACTIVE }),
    db.newsletterSubscriber.count({ where: { confirmedAt: null, unsubscribedAt: null } }),
    db.newsletterSubscriber.count({ where: { unsubscribedAt: { not: null } } }),
    db.newsletterSubscriber.count({ where }),
    db.newsletterIssue.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { _count: { select: { deliveries: { where: { status: "SENT" } } } } } }),
  ]);
  const page = paginate(params, matching);
  const people = await db.newsletterSubscriber.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: page.skip, take: page.take });

  return (
    <>
      <DashboardHead
        title="Newsletter"
        lede="People subscribe at the foot of every page and under each blog post. Only those who confirm by email receive it."
        action={
          <Button href="/admin/newsletter/new" variant="accent">
            <Plus className="size-4" aria-hidden />
            Write a newsletter
          </Button>
        }
      />
      <StatGrid cols={3}>
        <StatTile label="Subscribers" value={active} note="will receive the next one" tone={active ? "good" : "default"} />
        <StatTile label="Not confirmed yet" value={waiting} note="removed after 30 days" />
        <StatTile label="Unsubscribed" value={left} note="never emailed again" />
      </StatGrid>

      <Panel title="Your newsletters" flush className="mb-6">
        {letters.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {letters.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <Link href={`/admin/newsletter/${l.id}`} className="min-w-48 flex-1 font-medium hover:underline">{l.subject}</Link>
                <span className="text-sm text-[var(--ink-muted)]">
                  {l.status === "DRAFT" ? `Changed ${blogDate(l.updatedAt.toISOString())}` : `${l._count.deliveries} delivered${l.sentAt ? `, ${blogDate(l.sentAt.toISOString())}` : ""}`}
                </span>
                <StatusPill tone={l.status === "SENT" ? "good" : l.status === "SENDING" ? "info" : "neutral"}>{l.status === "SENT" ? "Sent" : l.status === "SENDING" ? "Sending now" : "Draft"}</StatusPill>
                {l.status === "DRAFT" ? <ActionButton action={deleteLetter} fields={{ id: l.id }} variant="ghost" confirm="Delete draft">Delete</ActionButton> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-sm text-[var(--ink-muted)]">None yet. Write one, send yourself a test, then send it to everyone.</p>
        )}
      </Panel>

      <Panel title="People" aside={<TableSearch pathname="/admin/newsletter" placeholder="Find an email" className="sm:w-72" />} flush>
        {people.length ? (
          <TableShell className="rounded-none border-0" dense>
            <thead><tr><Th>Email</Th><Th>Joined</Th><Th>Status</Th><Th /></tr></thead>
            <tbody>
              {people.map((p) => (
                <Tr key={p.id}>
                  <Td className="max-w-72 break-all">{p.email}</Td>
                  <Td className="whitespace-nowrap">{blogDate(p.createdAt.toISOString())}</Td>
                  <Td>
                    {p.unsubscribedAt ? <StatusPill>Unsubscribed</StatusPill> : p.confirmedAt ? <StatusPill tone="good">Subscribed</StatusPill> : <StatusPill tone="warn">Not confirmed</StatusPill>}
                  </Td>
                  <Td className="text-right"><ActionButton action={removeSubscriber} fields={{ id: p.id }} variant="ghost" confirm="Erase this person">Erase</ActionButton></Td>
                </Tr>
              ))}
            </tbody>
          </TableShell>
        ) : (
          <p className="px-5 py-8 text-sm text-[var(--ink-muted)]">{q ? "Nobody matches that search." : "Nobody has subscribed yet."}</p>
        )}
      </Panel>
      <Pagination page={page} pathname="/admin/newsletter" params={params} label="people" />
    </>
  );
}
