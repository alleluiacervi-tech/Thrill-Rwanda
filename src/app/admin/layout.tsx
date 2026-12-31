import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import type { NavGroup } from "@/components/dashboard/nav-types";
import { db } from "@/lib/db";
import { unreadCount } from "@/lib/notifications";
import { requireAdmin, workspacesFor } from "@/lib/session";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();


  /* Three badges, all for work that is actually waiting on the admin. Counting
     anything else here would put a number on the sidebar of every page load
     for no decision. */
  const [newRequests, pendingProviders, pendingReviews, unread, me] = await Promise.all([
    db.enquiry.count({ where: { status: "NEW" } }),
    db.provider.count({ where: { status: "PENDING" } }),
    db.review.count({ where: { status: "PENDING" } }),
    unreadCount(user.id),
    db.user.findUnique({ where: { id: user.id }, select: { isSuperAdmin: true } }),
  ]);

  const workspaces = await workspacesFor(user, "admin");

  /* Named for the job, not the system: a new colleague should find a page
     without knowing the trade. `also` lists the other words they may type. */
  const groups: NavGroup[] = [
    {
      label: "Every day",
      items: [
        { label: "Home", href: "/admin", icon: "overview", also: "overview today start" },
        { label: "Requests", href: "/admin/enquiries", icon: "requests", badge: newRequests, also: "enquiries leads quotes customers whatsapp" },
        { label: "Mail", href: "/admin/mail", icon: "emails", also: "email inbox messages" },
        { label: "Clients", href: "/admin/contacts", icon: "users", also: "customers contacts people phone" },
        { label: "Flight tickets", href: "/admin/ticketing", icon: "transfers", also: "air ticketing airline pnr" },
        { label: "Online bookings", href: "/admin/bookings", icon: "bookings", also: "orders reservations" },
        { label: "Client problems", href: "/admin/support", icon: "support", also: "support help complaints cases" },
      ],
    },
    {
      label: "Website",
      items: [
        { label: "Trips, stays and cars", href: "/admin/listings", icon: "listings", also: "listings tours hotels vehicles prices" },
        { label: "Tembera i Wacu", href: "/admin/listings?kind=TEMBERA", icon: "tours", also: "editions group dates seats" },
        { label: "Blog", href: "/admin/blog", icon: "blog", also: "stories news posts articles" },
        { label: "Newsletter", href: "/admin/newsletter", icon: "newsletter", also: "subscribers letters" },
        { label: "Photos and films", href: "/admin/library", icon: "photos", also: "library pictures images video" },
        { label: "Reviews", href: "/admin/reviews", badge: pendingReviews, icon: "reviews", also: "stars ratings feedback" },
        { label: "Art Gallery", href: "/admin/art", icon: "photos", also: "imigongo crafts" },
        { label: "Wedding venues", href: "/admin/venues", icon: "venues", also: "events" },
        { label: "Meeting venues", href: "/admin/business-venues", icon: "venues", also: "business conference rooms" },
        { label: "Flight fares", href: "/admin/fares", icon: "transfers", also: "prices board" },
      ],
    },
    {
      label: "Partners",
      items: [
        { label: "Partners", href: "/admin/providers", icon: "providers", also: "providers operators hotel owners car hire" },
        {
          label: "Waiting for approval",
          href: "/admin/providers?status=PENDING",
          icon: "providers",
          badge: pendingProviders,
          also: "applications approve",
        },
        { label: "Suppliers", href: "/admin/suppliers", icon: "providers", also: "register contracts" },
        { label: "Company clients", href: "/admin/clients", icon: "venues", also: "corporate accounts" },
      ],
    },
    {
      label: "Money",
      items: [
        { label: "Trip payments and costs", href: "/admin/finance", icon: "payments", also: "finance off-site bank refunds profit" },
        { label: "Online payments", href: "/admin/payments", icon: "payments", also: "pesapal card gateway" },
        { label: "Reports", href: "/admin/reports", icon: "reports", also: "numbers statistics analytics" },
      ],
    },
    {
      label: "Settings",
      items: [
        { label: "Business details", href: "/admin/settings", icon: "settings", also: "settings phone address licence rules" },
        { label: "Team and access", href: "/admin/users", icon: "users", also: "staff users passwords roles" },
        { label: "What clients can book", href: "/admin/launch", icon: "settings", also: "launch controls request only direct" },
        { label: "Email wording", href: "/admin/emails", icon: "emails", also: "templates" },
        { label: "Legal pages", href: "/admin/legal", icon: "legal", also: "terms privacy cancellation" },
      ],
    },
    {
      label: "Advanced",
      items: [
        { label: "Before going live", href: "/admin/readiness", icon: "settings", also: "launch readiness checks" },
        { label: "Pages on Google", href: "/admin/search", icon: "overview", also: "search quality seo index" },
        // Used only when transfers are booked directly; requests do not need it.
        { label: "Transfer prices", href: "/admin/transfers", icon: "vehicles", also: "airport zones" },
        // Super admins only: the permanent record of who did what.
        ...(me?.isSuperAdmin ? [{ label: "Activity log", href: "/admin/activity", icon: "legal", also: "history audit" }] : []),
      ],
    },
  ];

  return (
    <DashboardShell
      groups={groups}
      role="ADMIN"
      userName={user.name ?? user.email}
      notifications={{ href: "/admin/notifications", unread }}
      workspaces={workspaces}
      area="Admin"
      helpHref="/admin/help"
    >
      {children}
    </DashboardShell>
  );
}
