import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { VehicleForm } from "@/components/dashboard/vehicle-form";
import { backToListings, verifiedProviders } from "@/app/admin/listings/new/shared";
import { requireAdmin } from "@/lib/session";

export const metadata = {
  title: "Add a vehicle",
  robots: { index: false, follow: false },
};

export default async function AdminNewVehiclePage({ searchParams }: { searchParams: Promise<{ provider?: string; collection?: string }> }) {
  await requireAdmin("/admin/listings");
  const providers = await verifiedProviders("CAR");

  return (
    <>
      <DashboardHead
        back={backToListings}
        title="Add a vehicle"
        lede="Choose the partner who owns the car, or add a new one here. It saves as a draft; publish it when the details and photos are right."
      />
      <VehicleForm providers={providers} defaultProviderId={(await searchParams).provider} basePath="/admin/listings" />
    </>
  );
}
