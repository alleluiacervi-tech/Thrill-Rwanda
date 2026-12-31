import { DeskHelp } from "@/components/dashboard/desk-help";
import { requireEnquiryStaff } from "@/lib/enquiry-access";
import { isFinance } from "@/lib/enquiry-workflow";

export const metadata = { title: "How to use this", robots: { index: false, follow: false } };

export default async function Page() {
  return <DeskHelp base="/staff" finance={isFinance(await requireEnquiryStaff())} />;
}
