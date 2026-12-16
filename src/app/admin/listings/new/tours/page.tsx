import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { TourForm } from "@/components/dashboard/tour-form";
import { backToListings, verifiedProviders } from "@/app/admin/listings/new/shared";
import { requireAdmin } from "@/lib/session";

export const metadata = {
  title: "Add a trip",
  robots: { index: false, follow: false },
};

export default async function AdminNewTourPage({ searchParams }: { searchParams: Promise<{ provider?: string; collection?: string; days?: string }> }) {
  await requireAdmin("/admin/listings");
  const providers = await verifiedProviders("TOUR");
  const { provider, collection, days } = await searchParams;
  const tembera = collection === "TEMBERA";

  return (
    <>
      <DashboardHead
        back={backToListings}
        title={tembera ? "Add a Tembera i Wacu edition" : "Add a trip"}
        lede={tembera ? "Tembera i Wacu is three trips: 3, 5 and 10 days, one fixed price each, on set group dates. Fill in the trip, save it, then add its dates and approve it." : "Choose the partner who operates the trip, or add a new one here. It saves as a draft; then add dates if it runs on fixed departures, and approve it to put it on the site."}
      />
      <TourForm providers={providers} defaultProviderId={provider} defaultCollection={tembera ? "TEMBERA" : undefined} defaultDays={days ? Number(days) : undefined} basePath="/admin/listings" />
    </>
  );
}
