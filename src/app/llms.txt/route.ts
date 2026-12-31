import { AUDIENCE_LABELS, publishedFacts, factValue, factDate } from "@/lib/facts";
import { GUIDES } from "@/lib/guides";
import { SERVICES } from "@/lib/organization-ld";
import { getSite } from "@/lib/settings";
import { company, site as siteMeta } from "@/lib/site";

export const dynamic = "force-dynamic";

/**
 * /llms.txt: a plain summary of the business for AI assistants (llmstxt.org).
 * Built from the same settings, service list and facts registry as the pages,
 * so it never says more than the site does.
 */
export async function GET() {
  const site = await getSite();
  const url = (path: string) => new URL(path, siteMeta.url).toString();
  const facts = publishedFacts(new Date());
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${company.registeredName} is a travel company registered in Rwanda in ${company.registeredOn.slice(0, 4)} (RDB company code ${company.companyCode}), with its desk in Kigali.` +
      (site.trust.licence ? ` RDB Tourism Operating Licence ${site.trust.licence}.` : ""),
    `Contact: ${site.contact.phone} (phone and WhatsApp), ${site.contact.email}. ${site.contact.address}.`,
    "",
    "## Services",
    ...SERVICES.map((s) => `- [${s.name}](${url(s.path)}): ${s.about}`),
    "",
    "## Data we publish",
    `- [Kigali Airfare Index](${url("/data/kigali-airfare-index")}): monthly lowest and median one-way fares from Kigali by route, in RWF, from our daily fare checks (CSV: ${url("/data/kigali-airfare-index.csv")}).`,
    `- [Cheap flights from Kigali](${url("/flights/cheap-flights-from-kigali")}): the lowest fare found on each route in the last 30 days.`,
    `- [Kigali venues and capacities](${url("/venues")}): meeting rooms, halls and gardens with the capacity each operator publishes, by layout.`,
    "",
    "## Guides",
    ...GUIDES.map((g) => `- [${g.title}](${url(`/guides/${g.slug}`)}): ${g.description}`),
    `- [What changed in Rwanda travel](${url("/updates")}): dated changes to the fees and rules above.`,
    "",
    "## Rwanda travel facts (each checked at its source)",
    ...facts
      .filter((f) => f.unit === "USD" || f.unit === "RWF")
      .map((f) => `- ${f.label} (${AUDIENCE_LABELS[f.audience]}): ${factValue(f)}. Source: ${f.sourceUrl}, checked ${factDate(f.verifiedAt)}.`),
    "",
    "## Policies",
    `- [How it works](${url("/how-it-works")})`,
    `- [Cancellation terms](${url("/legal/cancellation")})`,
    `- [About us](${url("/about")})`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" },
  });
}
