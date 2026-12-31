import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireEnquiryStaff } from "@/lib/enquiry-access";
export const metadata: Metadata = {
  title: "Staff desk",
  robots: { index: false, follow: false },
};
export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requireEnquiryStaff();
  return (
    <DashboardShell
      role={actor.role === "ADMIN" ? "ADMIN" : (actor.staffRole ?? actor.role)}
      userName={actor.fullName}
      area="Staff desk"
      profileHref="/account"
      helpHref="/staff/help"
      groups={[
        {
          label: "Every day",
          items: [
            { label: "Requests", href: "/staff/enquiries", icon: "requests", also: "enquiries leads quotes" },
            { label: "Flight tickets", href: "/staff/ticketing", icon: "transfers", also: "air ticketing airline" },
            ...(actor.staffRole !== "FINANCE" || actor.role === "ADMIN" ? [{ label: "Clients", href: "/staff/contacts", icon: "users" as const }] : []),
            { label: "Reports", href: "/staff/reports", icon: "reports" },
            ...(actor.staffRole !== "FINANCE" || actor.role === "ADMIN" ? [{ label: "Client problems", href: "/staff/support", icon: "support" as const, also: "support complaints" }] : []),
            { label: "Suppliers", href: "/staff/suppliers", icon: "providers" },
            ...(actor.role === "ADMIN" || actor.staffRole === "FINANCE"
              ? [
                  {
                    label: "Trip payments and costs",
                    href: "/staff/finance",
                    icon: "payments",
                  },
                ]
              : []),
            { label: "My account", href: "/account", icon: "users" },
          ],
        },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
