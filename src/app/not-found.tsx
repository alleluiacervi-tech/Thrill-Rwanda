import { PageHero, PageShell } from "@/components/layout/page-shell";
import { primaryNav } from "@/lib/site";
import { getSite } from "@/lib/settings";
import type { Metadata } from "next";
import Link from "next/link";

const notFoundDescription = "That page is not on this site.";

/**
 * Fixed, not read from the request: reading headers here turned a missing
 * trip, car or hotel (pages built ahead of time) into a 500.
 */
export const metadata: Metadata = {
  title: "Page not found",
  description: notFoundDescription,
  robots: { index: false, follow: true },
  alternates: { canonical: null },
  openGraph: { description: notFoundDescription },
  twitter: { description: notFoundDescription },
};

export default async function NotFound() {
  const site = await getSite();
  return (
    <PageShell overHero>
      <PageHero
        title="This road doesn’t go anywhere"
        lede="The page has moved, or was never here. Try one of these, or ask us."
        image="/media/photos/nyungwe-road.jpg"
      >
        <nav aria-label="Popular pages" className="mt-8">
          <ul className="flex flex-wrap gap-x-7 gap-y-3 text-lg">
            {[{ href: "/", label: "Home" }, ...primaryNav].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="on-media text-white underline underline-offset-4">{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="on-media mt-8 text-white/90">
          Call {site.contact.phone} or <Link href="/contact" className="underline underline-offset-4">write to the desk</Link>.
        </p>
      </PageHero>
    </PageShell>
  );
}
