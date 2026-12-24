import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { ServiceEnquiryForm } from "@/components/booking/service-enquiry-form";
import { FlushTiles } from "@/components/journey/flush-tiles";
import {
  Answers,
  FaqSection,
  JourneyHero,
  PairWith,
  RequestSection,
} from "@/components/journey/sections";
import { Container, SectionHead } from "@/components/ui/primitives";
import { journeyImages, type Faq } from "@/lib/journeys";
import { requirePublicService } from "@/lib/publication";
import { getSite } from "@/lib/settings";
import { withSharing } from "@/lib/seo";

// The request form needs a fresh submission token on every load.
export const dynamic = "force-dynamic";

export const metadata: Metadata = withSharing({
  title: "School and group trips",
  description:
    "School trips, university field visits, teams and associations travelling across Rwanda, planned from one brief and confirmed by written quote.",
  alternates: { canonical: "/groups" },
}, "film");

/** What a visit can teach, and where in Rwanda it is taught. */
const subjects = [
  { title: "Conservation and biology", body: "Primates, the forest canopy and how a national park is protected. In Nyungwe rainforest and on Akagera's savannah." },
  { title: "History and civics", body: "The country's past and its recovery, guided with care for the age of the group. At Kigali's memorials and museums." },
  { title: "Geography", body: "Volcanoes, crater lakes and the Congo Nile divide, seen on the ground. In the Virungas and along Lake Kivu." },
  { title: "Culture and the arts", body: "Imigongo, weaving, music and dance, learned from the people who practise them. In craft villages and Kigali studios." },
];

const arranges = [
  { title: "One route for everyone", body: "An itinerary built around the group's purpose, pace and size." },
  { title: "Transport that fits", body: "Coaches and vehicles sized to the group and checked for the roads ahead." },
  { title: "Rooms together", body: "Rooms asked for in blocks, so the group stays in one place." },
  { title: "Meals for all", body: "Tables booked ahead and dietary needs passed to the kitchen." },
  { title: "Entries and permits", body: "Park, museum and activity entries requested for the full party." },
  { title: "One quote", body: "The total, the cost per person and the payment schedule, in writing." },
];

const faqs: Faq[] = [
  ["How large a group can you plan for?", "Tell us the number and we plan around it. Transport, rooms and entries are checked for the full party before we quote."],
  ["How are school trips supervised?", "Supervision is agreed with the school before the trip. Tell us how many staff are travelling and the ages of the students, and the plan is built around that."],
  ["Can parents see the plan and the cost?", "Yes. The quote sets out the itinerary and the cost per student in writing, so the school can share it."],
  ["Do you offer a single invoice for an organisation?", "The quote states the total and the payment schedule for the group. Credit and monthly billing are agreed separately, in writing."],
  ["Can we have an edition of Tembera i Wacu just for our group?", "Often, yes. Ask in your request and we will tell you what is possible for your dates and numbers."],
];

export default async function GroupsPage() {
  await requirePublicService("GROUP");
  const { publications } = await getSite();

  return (
    <PageShell overHero>
      <JourneyHero
        title="Travel together, planned as one"
        lede="A class, a team, a congregation or three generations of one family. Give us one brief and we plan the journey for everyone on it."
        image={journeyImages.groups}
        imagePosition="center 45%"
        crumbs={[{ label: "Groups & Schools" }]}
        primary={{ href: "#request", label: "Plan a group trip", service: "GROUP" }}
        secondary={{ href: "#schools", label: "School trips" }}
      />

      {/* ------------------------------------------------------- Audiences */}
      <section className="pt-20 sm:pt-28">
        <Container wide>
          <SectionHead title="Who is travelling?" />
        </Container>
        <FlushTiles
          className="mt-8 sm:mt-12"
          tiles={[
            { title: "Schools and universities", label: "Field trips tied to what is being taught", href: "#schools", image: "/media/photos/nyungwe-canopy-walk-2.jpeg" },
            { title: "Teams and companies", label: "Retreats, conferences and staff travel", href: "/corporate", image: "/media/photos/kigali-convention-centre-day.jpg" },
            { title: "Associations and families", label: "Churches, clubs, alumni and extended families", href: "#request", image: "/media/photos/film-choir.jpg" },
          ]}
        />
      </section>

      {/* --------------------------------------------------------- Schools */}
      <Answers
        id="schools"
        tone="forest"
        title="The lesson, moved outdoors"
        lede="Rwanda puts a rainforest, a savannah, a chain of volcanoes and a capital city within a few hours of each other. Tell us what the class is studying and we plan the visit around it."
        items={subjects}
      >
        <p className="mt-8 max-w-2xl leading-relaxed text-white/80">
          Supervision and group sizes are agreed with the school. The plan and the cost per student come in writing, ready to
          share with parents.
        </p>
      </Answers>

      <Answers
        title="What we arrange"
        lede="Every part is checked for the full party and listed on one written quote."
        items={arranges}
        image="/media/photos/nyungwe-road.jpg"
        imageAlt="The road through Nyungwe forest"
      />

      <RequestSection
        title="Tell us about your group"
        lede="Who is travelling, how many, roughly when and why. That is enough for us to start. A request does not reserve anything or take a payment."
        steps={[
          ["Send your brief", "The organisation, the number travelling and your dates."],
          ["We check, then quote", "The route, what is included, the cost per person and the total."],
          ["You decide", "Share the quote with your school or committee before anything is booked."],
        ]}
      >
        <ServiceEnquiryForm
          submissionKey={randomUUID()}
          journey="GROUP"
          context="Group or school trip"
        />
      </RequestSection>

      <PairWith
        keys={["tembera", "cityTour", "transport"]}
        publications={publications}
      />

      <FaqSection items={faqs} />
    </PageShell>
  );
}
