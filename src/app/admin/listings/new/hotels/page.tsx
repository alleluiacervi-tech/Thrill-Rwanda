import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { HotelForm } from "@/components/dashboard/hotel-form";
import { backToListings, verifiedProviders } from "@/app/admin/listings/new/shared";
import { requireAdmin } from "@/lib/session";

export const metadata = {
  title: "Add a property",
  robots: { index: false, follow: false },
};

export default async function AdminNewHotelPage({ searchParams }: { searchParams: Promise<{ provider?: string; collection?: string }> }) {
  await requireAdmin("/admin/listings");
  const providers = await verifiedProviders("HOTEL");

  return (
    <>
      <DashboardHead
        back={backToListings}
        title="Add a property"
        lede="Choose the partner who runs the property, or add a new one here. It saves as a draft with its room types; publish the property and at least one room to show it."
      />
      <HotelForm providers={providers} defaultProviderId={(await searchParams).provider} basePath="/admin/listings" />
    </>
  );
}
