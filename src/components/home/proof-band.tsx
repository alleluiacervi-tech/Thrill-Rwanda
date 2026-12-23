import Link from "next/link";
import { BadgeCheck, Building2, FileText, MessageCircle, Smartphone } from "lucide-react";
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
      ? { icon: BadgeCheck, title: "Licensed tour operator", body: `RDB licence ${site.trust.licence}` }
      : { icon: Building2, title: `Registered in Kigali since ${year}`, body: `${site.legalName} · RDB company code ${company.companyCode}` },
    { icon: FileText, title: "A written plan before you pay", body: "Prices, dates and conditions in writing. Asking costs nothing." },
    { icon: Smartphone, title: "Mobile money or card", body: "MTN MoMo, Airtel Money, Visa or Mastercard, through UrubutoPay." },
    site.contact.whatsappNumber
      ? { icon: MessageCircle, title: "A person on WhatsApp", body: site.contact.whatsappNumber }
      : null,
  ].filter((f): f is NonNullable<typeof f> => f !== null);

  return (
    <section aria-labelledby="proof-title" className="border-b border-[var(--line)] bg-white">
      <Container wide className="py-10 sm:py-12">
        <h2 id="proof-title" className="sr-only">
          Why book with {site.legalName}
        </h2>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-7 sm:gap-x-8 lg:grid-cols-4">
          {facts.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex flex-col gap-3 sm:flex-row sm:gap-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-forest-100 text-forest-800 ring-1 ring-forest-200">
                <Icon className="size-[1.125rem]" aria-hidden />
              </span>
              <span>
                <span className="block text-[0.9375rem] font-semibold leading-snug text-[var(--ink)] sm:text-base">{title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-[var(--ink-muted)]">{body}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-[var(--ink-muted)]">
          <Link href="/about" className="font-semibold text-forest-800 underline underline-offset-4">
            Who we are
          </Link>
          {" · "}
          <Link href="/how-it-works" className="font-semibold text-forest-800 underline underline-offset-4">
            How a request becomes a trip
          </Link>
        </p>
      </Container>
    </section>
  );
}
