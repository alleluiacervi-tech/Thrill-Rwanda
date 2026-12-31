import { DeskHelp } from "@/components/dashboard/desk-help";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "How to use this", robots: { index: false, follow: false } };

export default async function Page() {
  await requireAdmin();
  return <DeskHelp base="/admin" />;
}
