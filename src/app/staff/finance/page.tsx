import { FinanceReport } from "@/components/dashboard/finance-register";
import { Button } from "@/components/ui/button";
export default function Page() {
  return <FinanceReport action={<Button href="/staff/finance/collections" variant="quiet">Payments received</Button>} />;
}
