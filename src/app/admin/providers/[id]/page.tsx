import Link from "next/link";
import { notFound } from "next/navigation";
import { setProviderStatus } from "@/app/actions/admin";
import { ActionButton } from "@/components/dashboard/action-button";
import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Panel, StatusPill } from "@/components/dashboard/dash-ui";
import { LinkLoginForm, ProviderDetailsForm } from "@/components/dashboard/provider-desk-forms";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { providerKinds, requireAdmin } from "@/lib/session";

export const metadata = {
  title: "Provider",
  robots: { index: false, follow: false },
};

const STATUS = {
  PENDING: { label: "Awaiting approval", tone: "warn" },
  VERIFIED: { label: "Verified", tone: "good" },
  REJECTED: { label: "Rejected", tone: "neutral" },
  SUSPENDED: { label: "Suspended", tone: "alert" },
} as const;

export default async function ProviderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/providers/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const provider = await db.provider.findUnique({
    where: { id },
    include: {
      user: { select: { fullName: true, email: true, isActive: true } },
      supplier: { select: { id: true, name: true, status: true } },
      tours: { select: { id: true, name: true, isPublished: true, collection: true }, orderBy: { name: "asc" } },
      hotels: { select: { id: true, name: true, isPublished: true }, orderBy: { name: "asc" } },
      vehicles: { select: { id: true, make: true, model: true, year: true, isPublished: true }, orderBy: { make: "asc" } },
      _count: { select: { bookings: true } },
    },
  });
  if (!provider) notFound();

  const kinds = providerKinds(provider);
  const status = STATUS[provider.status];
  const listings = [
    ...provider.tours.map((t) => ({ href: `/admin/listings/tours/${t.id}/edit`, name: t.name, kind: t.collection === "TEMBERA" ? "Tembera edition" : "Trip", live: t.isPublished })),
    ...provider.hotels.map((h) => ({ href: `/admin/listings/hotels/${h.id}/edit`, name: h.name, kind: "Stay", live: h.isPublished })),
    ...provider.vehicles.map((v) => ({ href: `/admin/listings/vehicles/${v.id}/edit`, name: `${v.make} ${v.model} ${v.year}`, kind: "Car", live: v.isPublished })),
  ];
  const addLinks = [
    kinds.includes("TOUR") && { href: `/admin/listings/new/tours?provider=${provider.id}`, label: "Add a trip" },
    kinds.includes("HOTEL") && { href: `/admin/listings/new/hotels?provider=${provider.id}`, label: "Add a stay" },
    kinds.includes("CAR") && { href: `/admin/listings/new/vehicles?provider=${provider.id}`, label: "Add a car" },
  ].filter((l): l is { href: string; label: string } => !!l);

  return (
    <>
      <DashboardHead
        back={{ href: "/admin/providers", label: "Back to providers" }}
        title={provider.businessName}
        lede={
          provider.user
            ? `Runs their own dashboard as ${provider.user.fullName}. ${provider._count.bookings} booking${provider._count.bookings === 1 ? "" : "s"} on record.`
            : `Managed by the desk: no login of their own. ${provider._count.bookings} booking${provider._count.bookings === 1 ? "" : "s"} on record.`
        }
        action={<StatusPill tone={status.tone}>{status.label}</StatusPill>}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title="Business details" description="Used by the team. The business name also appears on listing pages as the operator.">
          <ProviderDetailsForm
            existing={{
              id: provider.id,
              businessName: provider.businessName,
              kinds,
              contactName: provider.contactName,
              contactEmail: provider.contactEmail,
              phone: provider.phone,
              city: provider.city,
              address: provider.address,
              taxId: provider.taxId,
              licenceNumber: provider.licenceNumber,
              about: provider.about,
            }}
          />
        </Panel>

        <div className="space-y-6">
          <Panel title="Listings" description={listings.length ? undefined : "Nothing listed yet."}>
            {listings.length ? (
              <ul className="divide-y divide-[var(--line)] text-sm">
                {listings.map((l) => (
                  <li key={l.href} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0">
                      <Link href={l.href} className="block truncate font-medium hover:underline">{l.name}</Link>
                      <span className="text-xs text-[var(--ink-muted)]">{l.kind}</span>
                    </span>
                    <StatusPill tone={l.live ? "good" : "neutral"}>{l.live ? "Published" : "Draft"}</StatusPill>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {addLinks.map((l) => (
                <Button key={l.href} href={l.href} variant="quiet" size="sm">{l.label}</Button>
              ))}
            </div>
          </Panel>

          <Panel title="Approval">
            <div className="flex flex-wrap gap-2">
              {provider.status !== "VERIFIED" ? (
                <ActionButton action={setProviderStatus} fields={{ providerId: provider.id, status: "VERIFIED" }} variant="primary">
                  Approve
                </ActionButton>
              ) : (
                <ActionButton action={setProviderStatus} fields={{ providerId: provider.id, status: "SUSPENDED" }} variant="ghost" confirm="Suspend and hide all their listings">
                  Suspend
                </ActionButton>
              )}
              {provider.status === "PENDING" ? (
                <ActionButton action={setProviderStatus} fields={{ providerId: provider.id, status: "REJECTED" }} variant="ghost" confirm="Confirm reject">
                  Reject
                </ActionButton>
              ) : null}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--ink-muted)]">
              Suspending hides every listing at once. Approving again does not republish them; publish each one when it is ready.
            </p>
          </Panel>

          <Panel title="Supplier register">
            {provider.supplier ? (
              <p className="text-sm">
                Linked to <strong>{provider.supplier.name}</strong> ({provider.supplier.status.toLowerCase()}). Contracts, costs and confirmation
                references are kept there.
              </p>
            ) : (
              <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                Not in the supplier register yet. Add them there to record their agreement and costs on quotes, and choose this provider in
                the supplier form so the two stay linked.
              </p>
            )}
            <Button href="/admin/suppliers" variant="quiet" size="sm" className="mt-3">
              Open the supplier register
            </Button>
          </Panel>

          <Panel title="Their own login">
            {provider.user ? (
              <p className="text-sm">
                {provider.user.fullName} · {provider.user.email}
                {provider.user.isActive ? "" : " (deactivated)"}
              </p>
            ) : (
              <LinkLoginForm providerId={provider.id} />
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
