import { db } from "@/lib/db";
import { CLOSED } from "@/lib/enquiry-workflow";

export type DeskTask = { count: number; title: string; hint: string; action: string; href: string; urgent: boolean };

const many = (n: number, one: string, more: string) => (n === 1 ? one : more);

/**
 * The work waiting on an administrator, most pressing first. Only what
 * someone can act on now is here, so an empty list means all caught up.
 */
export async function deskTasks(now = new Date()): Promise<DeskTask[]> {
  const recently = new Date(now.getTime() - 14 * 86_400_000);
  const open = { notIn: CLOSED };
  const [fresh, late, paying, bookings, problems, unsent, firstUnsent, partners, reviews] = await Promise.all([
    db.enquiry.count({ where: { status: "NEW" } }),
    db.enquiry.count({ where: { status: open, nextFollowUp: { lt: now } } }),
    db.enquiry.count({ where: { status: "AWAITING_PAYMENT" } }),
    db.booking.count({ where: { status: "PENDING" } }),
    db.supportCase.count({ where: { status: { not: "RESOLVED" }, nextActionAt: { lt: now } } }),
    db.notificationJob.count({ where: { status: { in: ["FAILED", "BLOCKED"] }, createdAt: { gte: recently }, enquiry: { status: open } } }),
    db.notificationJob.findFirst({
      where: { status: { in: ["FAILED", "BLOCKED"] }, createdAt: { gte: recently }, enquiry: { status: open } },
      orderBy: { createdAt: "desc" },
      select: { enquiry: { select: { reference: true } } },
    }),
    db.provider.count({ where: { status: "PENDING" } }),
    db.review.count({ where: { status: "PENDING" } }),
  ]);

  return [
    {
      count: fresh,
      title: many(fresh, "New request to answer", "New requests to answer"),
      hint: "Nobody has replied to them yet",
      action: "Answer",
      href: "/admin/enquiries?status=NEW",
      urgent: true,
    },
    {
      count: late,
      title: many(late, "Follow-up is late", "Follow-ups are late"),
      hint: "The reminder date has passed",
      action: "Follow up",
      href: "/admin/enquiries?due=overdue",
      urgent: true,
    },
    {
      count: problems,
      title: many(problems, "Client problem to solve", "Client problems to solve"),
      hint: "The next step is due",
      action: "Open",
      href: "/admin/support",
      urgent: true,
    },
    {
      count: unsent,
      title: many(unsent, "Email or alert was not sent", "Emails or alerts were not sent"),
      hint: "In the last two weeks. Opens the latest one",
      action: "Check",
      href: `/admin/enquiries/${firstUnsent?.enquiry.reference ?? ""}`,
      urgent: true,
    },
    {
      count: bookings,
      title: many(bookings, "Online booking to confirm", "Online bookings to confirm"),
      hint: "Waiting for a yes from us or the partner",
      action: "Confirm",
      href: "/admin/bookings?status=PENDING",
      urgent: false,
    },
    {
      count: paying,
      title: many(paying, "Client has accepted and needs to pay", "Clients have accepted and need to pay"),
      hint: "Check whether the money has arrived",
      action: "Check",
      href: "/admin/enquiries?status=AWAITING_PAYMENT",
      urgent: false,
    },
    {
      count: partners,
      title: many(partners, "Partner to approve", "Partners to approve"),
      hint: "They cannot appear on the website until you decide",
      action: "Review",
      href: "/admin/providers?status=PENDING",
      urgent: false,
    },
    {
      count: reviews,
      title: many(reviews, "Review to read and publish", "Reviews to read and publish"),
      hint: "Written by clients after their trip",
      action: "Read",
      href: "/admin/reviews",
      urgent: false,
    },
  ].filter((task) => task.count > 0);
}
