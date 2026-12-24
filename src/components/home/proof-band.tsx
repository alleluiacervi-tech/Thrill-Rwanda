import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import type { SiteInfo } from "@/lib/site-config";
import { company } from "@/lib/site";

/**
 * Facts a visitor can check, straight after the two doors: who we are, how a
 * plan is agreed, how money moves, and who answers. Only what is true and
 * on record (the RDB registry, the checkout, the request rules); the licence
 * line appears once its number is entered in Admin → Settings. No badges,
 * no counts, no claims without a source.
 */
export function ProofBand({ site }: { site: Pick<SiteInfo, "legalName" | "trust" | "contact"> }) {
  const year = company.registeredOn.slice(0, 4);
  const facts = [
    site.trust.licence
      ? { title: "Licensed tour operator", body: `RDB licence ${site.trust.licence}` }
      : { title: `Registered in Kigali since ${year}`, body: `${site.legalName}, RDB company code ${company.companyCode}` },
    { title: "A written plan before you pay", body: "Prices, dates and conditions in writing. Asking costs nothing." },
    { title: "Mobile money or card", body: "MTN MoMo, Airtel Money, Visa or Mastercard, through UrubutoPay." },
    site.contact.whatsappNumber
      ? { title: "A person on WhatsApp", body: site.contact.whatsappNumber }
      : null,
  ].filter((f): f is NonNullable<typeof f> => f !== null);

  return (
    <section aria-labelledby="proof-title" className="border-b border-[var(--line)] bg-white">
      <Container wide className="py-10 sm:py-12">
        <h2 id="proof-title" className="sr-only">
          Why book with {site.legalName}
        </h2>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-7 sm:gap-x-8 lg:grid-cols-4">
          {facts.map(({ title, body }) => (
            <li key={title} className="border-t border-[var(--ink)] pt-4">
              <span className="block font-display text-[1.375rem] leading-[1.12] tracking-[-0.01em] text-[var(--ink)] sm:text-2xl">{title}</span>
              <span className="mt-2 block text-sm leading-relaxed text-[var(--ink-muted)]">{body}</span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-[var(--ink-muted)]">
          <Link href="/about" className="font-semibold text-forest-800 underline underline-offset-4">
            Who we are
          </Link>
          <span className="inline-block w-6" />
          <Link href="/how-it-works" className="font-semibold text-forest-800 underline underline-offset-4">
            How a request becomes a trip
          </Link>
        </p>
      </Container>
    </section>
  );
}
