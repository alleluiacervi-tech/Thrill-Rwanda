import Image from "next/image";
import Link from "next/link";
import { ResidencyPrice } from "@/components/booking/residency-price";
import { LocalPrice } from "@/components/currency/local-price";
import { PageActions } from "@/components/layout/page-actions";
import { listTours } from "@/lib/catalogue";
import { getFareBoard } from "@/lib/fare-board";
import { routePath } from "@/lib/flight-destinations";
import { guideTopic } from "@/lib/guide-offer";
import { tripsInPark } from "@/lib/national-parks";
import { groupTourVersions } from "@/lib/tour-versions";

/**
 * Right after a guide's answer: the trips, fares or pickup that the question
 * leads to, with the page's own button. Up to three, one line each, so the
 * reader is back in the guide within a screen.
 */
export async function GuideNext({ slug }: { slug: string }) {
  const topic = guideTopic(slug);

  if (topic.sells === "flights") {
    const board = await getFareBoard().catch(() => null);
    const fares = (board?.cheap ?? []).filter((f, i, all) => all.findIndex((g) => g.place.code === f.place.code) === i).slice(0, 3);
    return (
      <Block title="Flights to and from Kigali" note={fares.length ? "Lowest fares from Kigali in our latest check. The fare is confirmed before you pay." : "Our Kigali desk compares the airlines for your dates."}>
        {fares.map((fare) => (
          <Line key={fare.place.code} href={routePath(fare.place)} name={`Kigali to ${fare.place.city}`} detail={fare.airline} price={<LocalPrice amount={fare.amount.value} currency={fare.amount.currency} label={fare.price} />} />
        ))}
      </Block>
    );
  }
  if (topic.sells === "pickup")
    return <Block title="Be met at arrivals" note="Send your flight number. We reply with the car, the driver's details and the price." />;

  const tours = await listTours().catch(() => []);
  const own = topic.sells === "park" ? tripsInPark(topic.park, tours) : topic.sells === "city" ? tours.filter((t) => t.collection === "CITY_TOUR") : tours.filter((t) => t.collection !== "TEMBERA");
  const trips = groupTourVersions(own).slice(0, 3);
  return (
    <Block
      title={topic.sells === "park" ? topic.heading : topic.sells === "city" ? "A guided day in Kigali" : "Trips in Rwanda"}
      note={trips.length ? "Guide prices per person, with transport and a guide." : "Tell us your dates and what you like. We plan the rest."}
    >
      {trips.map((tour) => (
        <Line
          key={tour.slug}
          href={`/tours/${tour.slug}`}
          image={tour.image}
          name={tour.name}
          detail={`${tour.durationDays} ${tour.durationDays === 1 ? "day" : "days"} in ${tour.destination}`}
          price={<ResidencyPrice rates={tour} currency={tour.currency} fallback={tour.collection === "TEMBERA" ? "CITIZEN" : undefined} />}
        />
      ))}
    </Block>
  );
}

function Block({ title, note, children }: { title: string; note: string; children?: React.ReactNode }) {
  return (
    <section className="mt-10 bg-bone-100 p-5 sm:p-8">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 text-sm text-[var(--ink-muted)]">{note}</p>
      <ul className="mt-4 empty:hidden">{children}</ul>
      <PageActions second={false} className="mt-6" />
    </section>
  );
}

function Line({ href, image, name, detail, price }: { href: string; image?: string | null; name: string; detail: string; price: React.ReactNode }) {
  return (
    <li className="group relative flex items-center gap-4 border-t border-[var(--line-strong)] py-3.5">
      {image ? (
        <span className="relative block size-16 shrink-0 overflow-hidden bg-bone-200 sm:h-16 sm:w-24">
          <Image src={image} alt="" fill sizes="96px" className="object-cover" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <Link href={href} className="block font-semibold leading-snug underline-offset-4 after:absolute after:inset-0 group-hover:underline">
          {name}
        </Link>
        <span className="block text-sm text-[var(--ink-muted)]">{detail}</span>
      </span>
      <span className="shrink-0 text-right text-sm">
        <span className="block text-xs text-[var(--ink-faint)]">From</span>
        <span className="font-semibold">{price}</span>
      </span>
    </li>
  );
}
