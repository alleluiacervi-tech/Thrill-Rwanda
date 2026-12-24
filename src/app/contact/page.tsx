import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FormPage, PageShell } from "@/components/layout/page-shell";
import { EnquiryForm } from "@/components/booking/enquiry-form";
import { getSite } from "@/lib/settings";
import { withSharing } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  return withSharing({
    title: "Contact our Kigali travel desk",
    description: `Call, WhatsApp or email ${site.name} in Kigali about trips in Rwanda, flights from Kigali, events and group travel.`,
    alternates: { canonical: "/contact" },
  }, "film");
}

export default async function ContactPage() {
  const site = await getSite();
  const { phone, phoneHref, phoneAlt, whatsapp, email, address, hours } = site.contact;

  return (
    <PageShell>
      <FormPage
        title="Talk to our Kigali desk"
        lede={
          <dl className="space-y-4 [&_a]:underline [&_a]:underline-offset-4 [&_dt]:text-sm [&_dt]:text-white/75">
            {whatsapp ? (
              <div>
                <dt>WhatsApp, quickest for a short question</dt>
                <dd className="text-xl"><a href={whatsapp}>{phone}</a></dd>
              </div>
            ) : null}
            {phoneHref ? (
              <div>
                <dt>Phone</dt>
                <dd className="text-xl"><a href={phoneHref}>{phone}</a>{phoneAlt ? `, ${phoneAlt}` : ""}</dd>
              </div>
            ) : null}
            {email ? (
              <div>
                <dt>Email</dt>
                <dd className="break-words text-xl"><a href={`mailto:${email}`}>{email}</a></dd>
              </div>
            ) : null}
            {address || hours ? (
              <div>
                <dt>Where and when</dt>
                <dd>{[address, hours].filter(Boolean).join(". ")}</dd>
              </div>
            ) : null}
          </dl>
        }
        crumbs={[{ label: "Contact" }]}
        image="/media/photos/kigali-convention-centre-day.jpg"
        imagePosition="60% center"
      >
        <h2 className="mb-8 font-display text-[clamp(2rem,1.5rem+1.6vw,3rem)] font-light leading-[1] tracking-[-0.03em]">Or send us the details</h2>
        <Suspense fallback={<p>Loading the form…</p>}>
          <EnquiryForm submissionKey={randomUUID()} />
        </Suspense>
      </FormPage>
    </PageShell>
  );
}
