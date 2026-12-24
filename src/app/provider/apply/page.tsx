import { DashboardHead } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";

export default async function ProviderApplyPage() {
  await requireUser("/provider/apply");

  return (
    <>
      <DashboardHead
        title="List your business with us"
        lede="This account isn't linked to a business yet. The desk sets that up for you."
      />
      <div className="max-w-xl">
        <p className="leading-relaxed">
          Send us your business name, what you offer and where. We&rsquo;ll check your papers and prices with you, agree terms
          in writing, then open your provider portal on this account.
        </p>
        <Button href="/contact?subject=Provider%20application" variant="accent" className="mt-7">
          Tell us about your business
        </Button>
      </div>
    </>
  );
}
