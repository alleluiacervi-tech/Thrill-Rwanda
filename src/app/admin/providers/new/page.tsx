import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Panel } from "@/components/dashboard/dash-ui";
import { ProviderDetailsForm } from "@/components/dashboard/provider-desk-forms";
import { requireAdmin } from "@/lib/session";

export const metadata = {
  title: "Add a provider",
  robots: { index: false, follow: false },
};

export default async function NewProviderPage() {
  await requireAdmin("/admin/providers/new");
  return (
    <>
      <DashboardHead
        back={{ href: "/admin/providers", label: "Back to providers" }}
        title="Add a provider"
        lede="A partner the desk works with: a lodge, a car company, a guide. They are verified at once and need no login; you add and run their listings. You can also add one from any listing form."
      />
      <Panel className="max-w-3xl">
        <ProviderDetailsForm />
      </Panel>
    </>
  );
}
