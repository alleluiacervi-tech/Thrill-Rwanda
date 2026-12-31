import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { db } from "@/lib/db";
import { unreadCount } from "@/lib/notifications";
import { requireUser, workspacesFor } from "@/lib/session";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};


export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser("/account");
  const [unread, workspaces, companies] = await Promise.all([
    unreadCount(user.id),
    workspacesFor(user, "customer"),
    db.corporateMember.count({ where: { userId: user.id, active: true, account: { active: true } } }),
  ]);

  const nav = [
    { label: "Overview", href: "/account" },
    { label: "Bookings", href: "/account/bookings" },
    { label: "Requests", href: "/account/enquiries" },
    // Only for people a company has added: for everyone else the page has nothing to say.
    ...(companies ? [{ label: "Company travel", href: "/account/corporate" }] : []),
    { label: "Notifications", href: "/account/notifications", badge: unread },
    { label: "Profile", href: "/account/profile" },
    { label: "Security", href: "/account/security" },
  ];

  return (
    <DashboardShell
      nav={nav}
      role={user.role ?? "CUSTOMER"}
      userName={user.name ?? user.email}
      notifications={{ href: "/account/notifications", unread }}
      workspaces={workspaces}
      traveller
    >
      {children}
    </DashboardShell>
  );
}
