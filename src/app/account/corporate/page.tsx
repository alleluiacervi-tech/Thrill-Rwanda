import { AccountEmpty, AccountHead, AccountSection, RequestRows } from "@/components/dashboard/account-ui";
import { Button } from "@/components/ui/button";
import { requestRow } from "@/lib/account-rows";
import { db } from "@/lib/db";
import { requestTitle } from "@/lib/request-title";
import { requireUser } from "@/lib/session";

export default async function Page() {
  const user = await requireUser("/account/corporate");
  const members = await db.corporateMember.findMany({
    where: { userId: user.id, active: true, account: { active: true } },
    select: {
      account: {
        select: {
          id: true,
          name: true,
          cases: {
            where: { active: true },
            select: {
              enquiry: { select: { reference: true, service: true, status: true, createdAt: true, details: true } },
            },
          },
        },
      },
    },
  });

  return (
    <>
      <AccountHead
        title="Company travel"
        lede="Trips the desk has shared with everyone in your company account. You see only these, not a colleague's other requests, and seeing a quote here doesn't let you accept it."
      />
      {members.map(({ account }) => (
        <AccountSection key={account.id} title={account.name}>
          {account.cases.length ? (
            <RequestRows
              rows={account.cases.map(({ enquiry }) => requestRow({ ...enquiry, title: requestTitle(enquiry.service, enquiry.details) }))}
            />
          ) : (
            <p className="py-6 leading-relaxed text-[var(--ink-muted)]">Nothing has been shared yet. Ask the desk to share a trip with your company.</p>
          )}
        </AccountSection>
      ))}
      {!members.length ? (
        <AccountEmpty
          title="You're not in a company account"
          body="If your company travels with us, ask the desk to add you. We confirm with your company first who may see its trips."
          action={<Button href="/corporate" variant="outline">About corporate travel</Button>}
        />
      ) : null}
    </>
  );
}
