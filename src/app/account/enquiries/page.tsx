import Link from "next/link";
import { AccountEmpty, AccountHead, RequestRows } from "@/components/dashboard/account-ui";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { requestRow } from "@/lib/account-rows";
import { clientCases, clientScope } from "@/lib/client-portal";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";
import { requireUser } from "@/lib/session";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser("/account/enquiries");
  const params = await searchParams;
  const page = paginate(params, await db.enquiry.count({ where: clientScope(user.id) }));
  const rows = await clientCases(user.id, page.skip, page.take);

  return (
    <>
      <AccountHead title="Requests" lede="What you've asked us to arrange, where each one stands, and your quotes." />
      {rows.length ? (
        <>
          <div className="border-t border-[var(--line-strong)]">
            <RequestRows rows={rows.map(requestRow)} />
          </div>
          <Pagination page={page} pathname="/account/enquiries" params={params} label="requests" quiet />
          <p className="mt-10 max-w-xl leading-relaxed text-[var(--ink-muted)]">
            Is one missing? We link a request to your account only after checking it&rsquo;s yours.{" "}
            <Link href="/support" className="link-draw font-medium text-[var(--ink)]">Send us its reference</Link> and
            we&rsquo;ll add it.
          </p>
        </>
      ) : (
        <AccountEmpty
          title="No requests here yet"
          body="Already sent us one? We link it to your account only after checking it's yours, even when the email matches. Send us its reference and we'll add it."
          action={
            <>
              <Button href="/enquire" variant="accent">Send a request</Button>
              <Button href="/support" variant="outline">Contact the desk</Button>
            </>
          }
        />
      )}
    </>
  );
}
