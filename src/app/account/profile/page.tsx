import Link from "next/link";
import { AccountHead, Facts } from "@/components/dashboard/account-ui";
import { AccountProfileForm } from "@/components/dashboard/account-profile-form";
import { longDate } from "@/lib/account-rows";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export default async function ProfilePage() {
  const sessionUser = await requireUser("/account/profile");

  const user = await db.user.findUniqueOrThrow({
    where: { id: sessionUser.id },
    select: { fullName: true, email: true, phone: true, createdAt: true },
  });

  return (
    <>
      <AccountHead title="Profile" lede="How we address you and reach you about a trip." />

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        <div className="max-w-xl">
          <AccountProfileForm user={{ fullName: user.fullName, phone: user.phone }} />
        </div>
        <section className="border-t border-[var(--line-strong)] pt-2">
          <h2 className="sr-only">Your account</h2>
          <Facts rows={[{ label: "Sign-in email", value: user.email }, { label: "Member since", value: longDate(user.createdAt) }]} />
          <p className="mt-4 leading-relaxed text-[var(--ink-muted)]">
            To change your email, <Link href="/contact" className="link-draw font-medium text-[var(--ink)]">contact us</Link>: we
            check it&rsquo;s you first. To change your password, sign out and choose &ldquo;Forgot password&rdquo;.
          </p>
        </section>
      </div>
    </>
  );
}
