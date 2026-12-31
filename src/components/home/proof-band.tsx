import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import type { SiteInfo } from "@/lib/site-config";
import { company } from "@/lib/site";

/**
 * Facts a visitor can check, in one quiet strip at the foot of the homepage.
 * Only what is true and on record (the RDB registry, the checkout, the request
 * rules); the licence line appears once its number is entered in Admin →
 * Settings. No badges, no counts, no claims without a source.
 */
export function ProofBand({ site }: { site: Pick<SiteInfo, "name" | "legalName" | "trust" | "contact"> }) {
  const { whatsapp, whatsappNumber } = site.contact;
  const facts = [
    site.trust.licence
      ? { title: "Licensed", body: `A licensed tour operator, RDB licence ${site.trust.licence}.` }
      : { title: `Since ${company.registeredOn.slice(0, 4)}`, body: `${site.legalName} is registered in Kigali. RDB company code ${company.companyCode}.` },
    { title: "In writing", body: "You get prices, dates and conditions in writing before you pay. Asking costs nothing." },
    { title: "MoMo or card", body: "MTN MoMo, Airtel Money, Visa or Mastercard, through UrubutoPay." },
    whatsappNumber ? { title: "On WhatsApp", body: "Write to us and a person answers.", link: whatsapp ? { href: whatsapp, label: whatsappNumber } : null } : null,
  ].filter((f) => f !== null);

  return (
    <section aria-labelledby="proof-title" className="border-t border-[var(--line)] py-10 sm:py-12">
      <Container wide>
        <div className="flex flex-col gap-3 md:flex-row md:items-baseline md:justify-between md:gap-10">
          <h2 id="proof-title" className="text-subtitle">Arranged in Kigali, agreed in writing</h2>
          <p className="flex flex-wrap gap-x-6">
            <Link href="/about" className="inline-block py-1.5 text-sm font-semibold underline underline-offset-4">Who we are</Link>
            <Link href="/how-it-works" className="inline-block py-1.5 text-sm font-semibold underline underline-offset-4">How a request becomes a trip</Link>
          </p>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-5 border-t border-[var(--line-strong)] sm:gap-x-8 lg:grid-cols-4">
          {facts.map(({ title, body, ...fact }) => (
            <div key={title} className="pt-5">
              <dt className="font-semibold text-[var(--heading)]">{title}</dt>
              <dd className="mt-1 max-w-[19rem] text-sm leading-relaxed text-[var(--ink-muted)]">
                {body}
                {"link" in fact && fact.link ? (
                  <>
                    {" "}
                    <a
                      href={`${fact.link.href}?text=${encodeURIComponent(`Hi ${site.name}, I'd like to ask about a trip.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-service="OTHER"
                      data-placement="WHATSAPP"
                      className="whitespace-nowrap font-semibold text-[var(--ink)] underline underline-offset-4"
                    >
                      {fact.link.label}
                    </a>
                  </>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
