import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Banknote, BedDouble, Bus, Check, Map as MapIcon, Ticket, UtensilsCrossed } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import type { HeroSlide } from "@/components/layout/hero-backdrop";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { JourneyIcon } from "@/components/journey/icons";
import { FaqSection, JourneyHero, PairWith, RequestSection } from "@/components/journey/sections";
import { RevealOffer, type OfferItem } from "@/components/journey/reveal-offer";
import { Container } from "@/components/ui/primitives";
import { journeyImages, type Faq } from "@/lib/journeys";
import { requirePublicService } from "@/lib/publication";
import { getSite } from "@/lib/settings";

// The request form needs a fresh submission token on every load.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Group & school tours in Rwanda",
  description:
    "School trips, university field visits, teams and associations travelling across Rwanda, planned from one brief and confirmed by written quote.",
  alternates: { canonical: "/groups" },
};

/** Groups on the move: a trek, a culture visit, the forest, a conference, a safari. */
const heroSlides: HeroSlide[] = [
  { src: "/media/photos/volcanoes-trek.jpeg", position: "center 55%", phone: "30% 60%" },
  { src: "/media/photos/intore-dancers.jpg", position: "center 55%", phone: "45% 55%" },
  { src: "/media/photos/nyungwe-canopy-walk.jpeg", position: "center 45%", phone: "25% 50%" },
  { src: "/media/photos/kigali-convention-centre-day.jpg", position: "center 50%", phone: "55% 50%" },
  { src: "/media/photos/akagera-safari-vehicle.jpg", position: "center 55%", phone: "50% 55%" },
];

const audiences = [
  { icon: "graduation", name: "Schools and universities", body: "Field trips built around the syllabus.", href: "#schools", cta: "School trips" },
  { icon: "handshake", name: "Teams and companies", body: "Retreats, conferences and staff travel.", href: "/corporate", cta: "Company travel" },
  { icon: "users", name: "Associations and families", body: "Churches, clubs and family reunions.", href: "#request", cta: "Plan a trip" },
] as const;

const arranges: OfferItem[] = [
  { icon: MapIcon, title: "One route", body: "Built around your purpose and pace." },
  { icon: Bus, title: "Transport", body: "Vehicles sized to the group." },
  { icon: BedDouble, title: "Rooms together", body: "Booked in blocks, in one place." },
  { icon: UtensilsCrossed, title: "Meals", body: "Dietary needs passed on ahead." },
  { icon: Ticket, title: "Entries and permits", body: "Parks, museums and activities." },
  { icon: Banknote, title: "One quote", body: "Per person and in total." },
];

/** What a visit can teach, and where in Rwanda it is taught. */
const subjects = [
  { icon: "leaf", subject: "Conservation and biology", places: "Nyungwe, Akagera" },
  { icon: "landmark", subject: "History and civics", places: "Kigali memorials and museums" },
  { icon: "mountain", subject: "Geography", places: "Virunga volcanoes, Lake Kivu" },
  { icon: "palette", subject: "Culture and the arts", places: "Craft villages, Kigali studios" },
] as const;

const teacherNotes = [
  "Supervision planned with the school",
  "A seat for every student",
  "Meals and dietary needs arranged",
  "Cost per student, ready for parents",
];

const faqs: Faq[] = [
  ["How large a group can you plan for?", "Tell us the number. Transport, rooms and entries are checked for the full party before we quote."],
  ["How are school trips supervised?", "We agree it with the school first, from the number of staff travelling and the students' ages."],
  ["Can parents see the plan and the cost?", "Yes. The quote shows the itinerary and the cost per student, ready to share."],
  ["Can our organisation get one invoice?", "The quote gives the total and the payment schedule. Credit or monthly billing is agreed separately, in writing."],
  ["Can we have Tembera u Rwanda just for our group?", "Often, yes. Ask in your request and we will say what works for your dates and numbers."],
];

export default async function GroupsPage() {
  await requirePublicService("GROUP");
  const { publications } = await getSite();

  return (
    <PageShell overHero>
      <JourneyHero
        eyebrow="Groups & schools"
        title="Travel together,"
        titleEm="planned as one."
        lede="A class, a team or a whole family. One brief, one plan, one written quote."
        image={journeyImages.groups}
        slides={heroSlides}
        crumbs={[{ label: "Groups & Schools" }]}
        facts={[
          { label: "How it is bought", value: "Written quote" },
          { label: "Priced", value: "Per person and in total" },
          { label: "Planned from", value: "One brief" },
        ]}
        primary={{ href: "#request", label: "Plan a group trip", service: "GROUP" }}
        secondary={{ href: "#schools", label: "School trips" }}
      />

      {/* ------------------------------------------------------- Audiences */}
      <section aria-labelledby="groups-who" className="border-b border-[var(--line)] bg-white">
        <Container wide>
          <h2 id="groups-who" className="sr-only">Who we plan for</h2>
          <ul className="grid divide-y divide-[var(--line)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {audiences.map((a) => (
              <li key={a.name}>
                <Link href={a.href} className="group flex h-full items-start gap-4 py-7 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-lake-600 md:px-7 md:py-9 md:first:pl-0">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-forest-900 text-sun-400">
                    <JourneyIcon name={a.icon} className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-display text-[1.3rem] leading-tight text-forest-950">{a.name}</span>
                    <span className="mt-1 block text-[0.93rem] text-[var(--ink-muted)]">{a.body}</span>
                    <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 underline decoration-sun-500 decoration-2 underline-offset-4">
                      {a.cta}
                      <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ------------------------------------------- What we arrange, with photos */}
      <RevealOffer
        id="groups-arranges"
        title="Planned for the whole group"
        lede="Checked for everyone, listed on one quote."
        items={arranges}
        main={{ src: "/media/photos/kings-palace-nyanza.jpg", alt: "The King's Palace at Nyanza, a traditional royal residence with a thatched roof" }}
        inset={{ src: "/media/photos/volcanoes-summit-mist.jpeg", alt: "A ranger above the cloud line in the Virunga mountains" }}
        caption="Nyanza and the Virungas"
      />

      {/* --------------------------------------------------------- Schools */}
      <section id="schools" className="on-dark relative scroll-mt-24 overflow-hidden bg-forest-950 py-20 sm:py-24">
        <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(50% 70% at 90% 0%, rgb(47 128 96 / 0.5), transparent 70%)" }} />
        <div aria-hidden className="contours-light absolute inset-0 opacity-[0.05]" />
        <Container wide className="relative">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
            <div>
              <h2 className="text-display-sm text-white">
                The lesson, <em className="text-sun-400">moved outdoors</em>
              </h2>
              <p className="mt-4 max-w-md text-[1.0625rem] leading-relaxed text-forest-100/85">
                Rainforest, savannah, volcanoes and a capital, a few hours apart. Tell us the subject; we plan the visit.
              </p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {teacherNotes.map((note) => (
                  <li key={note} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sun-500 text-forest-950">
                      <Check className="size-3" strokeWidth={3} aria-hidden />
                    </span>
                    <span className="text-[0.93rem] leading-snug text-forest-100">{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <ul className="grid self-start border-t border-white/15 sm:grid-cols-2 sm:gap-x-8">
              {subjects.map((item) => (
                <li key={item.subject} className="flex items-center gap-4 border-b border-white/15 py-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-sun-400 ring-1 ring-white/15">
                    <JourneyIcon name={item.icon} className="size-5" />
                  </span>
                  <span>
                    <span className="block font-display text-[1.25rem] leading-tight text-white">{item.subject}</span>
                    <span className="mt-1 block text-sm text-forest-100/80">{item.places}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <RequestSection
        title={
          <>
            Tell us about <em>your group</em>
          </>
        }
        lede="Who, how many, roughly when and why. Nothing is booked or charged."
        steps={[
          ["Send your brief", "Organisation, numbers, dates."],
          ["We quote", "Route, inclusions, price per person."],
          ["You decide", "Share it before anything is booked."],
        ]}
      >
        <ServiceEnquiryForm submissionKey={randomUUID()} journey="GROUP" context="Group or school trip" />
      </RequestSection>

      <PairWith keys={["tembera", "cityTour", "transport"]} publications={publications} />

      <FaqSection items={faqs} />
    </PageShell>
  );
}
