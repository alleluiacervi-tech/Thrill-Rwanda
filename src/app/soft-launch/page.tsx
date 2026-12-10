import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";

// Where visitors land while the site is private to invited participants
// (src/app/layout.tsx). It says nothing a searcher needs, so it is noindex,
// with its own title, description and canonical instead of the homepage's.
export const metadata: Metadata = pageMetadata({
  title: "Travel desk preview",
  description: "This preview of the Thrill Rwanda travel desk is open to invited participants. Sign in with your verified account.",
  path: "/soft-launch",
  index: false,
});

export default function Page() {
  return (
    <main id="main" className="mx-auto max-w-xl space-y-6 px-6 py-24">
      <h1 className="text-4xl">Travel desk preview</h1>
      <p>
        This preview is open to invited participants. Sign in to your verified
        account, or contact the desk through the contact details supplied with
        your invitation.
      </p>
      <p>
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
      <p>
        <Link href="/account" className="underline">
          Existing bookings and account
        </Link>
      </p>
    </main>
  );
}
