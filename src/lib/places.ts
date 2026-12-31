import type { CatalogueTour } from "@/lib/catalogue";
import { parkPath, parks, tripsInPark, type Park } from "@/lib/national-parks";

/**
 * The destinations that are not national parks: Lake Kivu, Kigali and Nyanza.
 * They have the same shape as a park and use the same page, so every place in
 * Rwanda is told the same way. Parks keep their own addresses under
 * /national-parks. Distances, hours and sizes come from the facts registry.
 */

export const DESTINATIONS_PATH = "/destinations";

export type Place = Park & {
  /** Finds the trips that go here, by what the trip says it does. */
  trips: RegExp;
};

export const places: Place[] = [
  {
    id: "lake-kivu",
    name: "Lake Kivu",
    region: "Western Rwanda",
    title: "Lakeshore towns, islands and slow days",
    intro: "Deep green water below steep hills, with beaches in the north, islands half way down and a trail that follows the shore.",
    body: "",
    highlights: ["Boat trips", "Islands off Karongi", "The beach at Rubavu", "The Congo Nile Trail"],
    bestFor: "Rest after a trek, and time for two.",
    image: "/media/photos/lake-kivu-karongi.jpg",
    imagePosition: "70% center",
    imageAlt: "Islands on Lake Kivu from the air",
    detail: { src: "/media/photos/lake-kivu-islands-wide.jpg", alt: "Green hills and islands along Lake Kivu from the air" },
    doing: [
      { title: "Go out on the water", line: "A boat to the islands, or a kayak along the shore.", image: "/media/photos/lake-kivu-kayak.jpg", alt: "Kayaks passing an island on Lake Kivu" },
      { title: "Listen for the fishermen", line: "Off Karongi they sing as they paddle out, at dawn and at dusk.", image: "/media/photos/lake-kivu-fishermen.jpg", alt: "A fishing boat beside a wooded island on Lake Kivu" },
      { title: "Follow the Congo Nile Trail", line: "On foot or by bicycle, for a single stage or the whole shore.", image: "/media/photos/lake-kivu-hills.jpg", alt: "Two travellers on a green hillside above Lake Kivu" },
    ],
    stay: "Rubavu, the large town in the north, has hotels and lakeside bars. Karongi, half way down the lake, is quieter, below hills of pine and eucalyptus.",
    pins: [{ x: 21.9, y: 36.6 }],
    links: [
      { href: "/guides/lake-kivu-rwanda", label: "Lake Kivu guide" },
      { href: "/guides/is-rwanda-safe-to-visit", label: "Travel advice, including the border area" },
    ],
    story: [
      {
        heading: "Where the trip slows down",
        paragraphs: [
          "Lake Kivu lies in the Great Rift Valley, along Rwanda's western edge, ringed by mountains. It is the country's largest lake.",
          "Most people come here after the gorillas or on the way to Nyungwe. The days are simple: water, a boat, dinner by the shore.",
        ],
      },
      {
        heading: "Rubavu, Karongi, Rusizi",
        paragraphs: [
          "Rubavu, once called Gisenyi, is a waterfront of old mansions, hotels and sandy beaches. Karongi is the place for islands. Rusizi, in the far south, is where the trail ends and the road turns to Nyungwe.",
        ],
      },
      {
        heading: "For two",
        paragraphs: ["After an early gorilla trek, Kivu suits a honeymoon well. Ask us for a room facing the lake, a private boat and a day with no alarm."],
      },
    ],
    facts: [],
    registry: [
      { label: "Surface", key: "lake-kivu-area" },
      { label: "Congo Nile Trail, from Rubavu to Rusizi", key: "congo-nile-trail-length" },
      { label: "Time for the whole trail", key: "congo-nile-trail-duration" },
      { label: "From Rubavu to Volcanoes National Park", key: "rubavu-volcanoes-drive" },
    ],
    goodToKnow: [
      "The lake lies on the border with the DR Congo. Governments publish advice for the border area: read yours before you travel, as it can cover the shore and the islands.",
      "It fits between the volcanoes and Nyungwe, so the drive becomes part of the trip.",
      "The trail can be done one stage at a time.",
    ],
    source: { name: "Visit Rwanda", url: "https://visitrwanda.com/destinations/lake-kivu/", checked: "2026-12-10" },
    trips: /kivu|rubavu|karongi/i,
  },
  {
    id: "kigali",
    name: "Kigali",
    region: "Central Rwanda",
    title: "A capital on the hills",
    intro: "Clean, green and built across ridges and valleys: the city where almost every trip begins, and worth a day of its own.",
    body: "",
    highlights: ["The Genocide Memorial", "Art and craft", "Coffee", "Markets on foot"],
    bestFor: "History, art, food and a first day in Rwanda.",
    image: "/media/photos/kigali-convention-centre.jpg",
    imageAlt: "The dome of the Kigali Convention Centre behind its gardens",
    detail: { src: "/media/photos/kigali-centre-night.jpg", alt: "The centre of Kigali at night, from above" },
    doing: [
      { title: "See the city from its ridges", line: "The centre, the valleys and the hills beyond, from a viewpoint above it.", image: "/media/photos/kigali-evening.jpg", alt: "The towers of central Kigali at dusk" },
      { title: "Watch things being made", line: "Baskets, painting and imigongo, in studios and craft shops.", image: "/media/photos/craft-market.jpg", alt: "A traveller and a stallholder in a craft shop hung with baskets and printed cloth" },
      { title: "Stay for the evening", line: "Music, dance and dinner once the heat has gone.", image: "/media/photos/kigali-aerial-night.jpg", alt: "Kigali Convention Centre lit up at night, from the air" },
    ],
    stay: "From guesthouses to large hotels, all within reach of the airport. A first or last night here takes the rush out of a flight.",
    pins: [{ x: 58.3, y: 49.7 }],
    links: [{ href: "/guides/things-to-do-in-kigali", label: "Things to do in Kigali" }],
    story: [
      {
        heading: "Start where Rwanda starts",
        paragraphs: [
          "Most visitors pass through Kigali on the way to the parks. A day here changes how the rest of the country reads.",
          "Begin at the Genocide Memorial, unhurried. Then the city as it is now: galleries, coffee roasted in front of you, Kimironko market and the streets of Nyamirambo.",
        ],
      },
      {
        heading: "Museums and green places",
        paragraphs: [
          "The Rwanda Art Museum in Kanombe shows contemporary work by Rwandan and international artists. Nyandungu Eco Park and Umusambi Village, a sanctuary for rescued Grey Crowned Cranes, are both in the city.",
        ],
      },
      {
        heading: "Working in Kigali",
        paragraphs: ["Conferences and delegations meet here too. We arrange the venue, the rooms and the transfers, and a day out for afterwards."],
      },
    ],
    facts: [],
    registry: [
      { label: "Kigali Genocide Memorial", key: "kgm-opening-hours" },
      { label: "Where the memorial is", key: "kgm-location" },
      { label: "Akagera National Park by road", key: "kigali-akagera-drive" },
      { label: "Musanze, for the volcanoes, by road", key: "kigali-musanze-drive" },
      { label: "Community morning (Umuganda)", key: "umuganda" },
    ],
    feesGuide: { href: "/guides/things-to-do-in-kigali", label: "Things to do in Kigali: places and opening hours" },
    goodToKnow: [
      "On the last Saturday morning of the month most services close for Umuganda, the national morning of community work.",
      "Motorbike taxis are common, but Visit Rwanda warns that travel insurance may not cover them.",
      "A city day can fit between two flights. Send us the times and we tell you what is comfortable.",
    ],
    source: { name: "City of Kigali", url: "https://www.kigalicity.gov.rw/1/city-guide/what-to-visit-in-kigali", checked: "2026-12-10" },
    moreSources: [{ name: "Kigali Genocide Memorial", url: "https://kgm.rw/visit/", checked: "2026-12-10" }],
    trips: /kigali city|genocide memorial|kimironko/i,
  },
  {
    id: "nyanza",
    name: "Nyanza",
    region: "Southern Rwanda",
    title: "The royal seat, and the cattle of kings",
    intro: "The old royal capital: a thatched palace shaped like a beehive, and long-horned cattle whose keepers still sing to them.",
    body: "",
    highlights: ["The King's Palace", "Inyambo cattle", "Intore dance", "The museum at Huye"],
    bestFor: "Culture, on the road between Kigali and Nyungwe.",
    image: "/media/photos/nyanza-palace-gate.jpg",
    imagePosition: "center 55%",
    imageAlt: "The King's Palace in Nyanza, a thatched royal house",
    detail: { src: "/media/photos/nyanza-inyambo.jpg", alt: "A traveller meeting the long-horned Inyambo cattle and their keepers" },
    doing: [
      { title: "Watch Intore", line: "The dance of heroes. Tell us your date and we check whether there is a performance.", image: "/media/photos/intore-leap.jpg", alt: "Intore dancers leaping to the sound of drums" },
    ],
    stay: "Most travellers stop here for a morning on the way to Nyungwe or back to Kigali. If you would rather stay, we look for a room nearby.",
    pins: [{ x: 44.2, y: 70.6 }],
    links: [],
    story: [
      {
        heading: "A palace built the old way",
        paragraphs: [
          "The King's Palace is a reconstruction of the traditional royal residence, a thatched dwelling rebuilt with traditional materials only.",
          "Beside it stands the modern palace of 1931, where King Mutara III Rudahigwa lived.",
        ],
      },
      {
        heading: "The Inyambo",
        paragraphs: [
          "Behind the palace live a few long-horned Inyambo, descended from the king's herd. The cattle once played a part in ceremonies honouring the king. Their keepers tend them and sing to them, which keeps a tradition alive.",
        ],
      },
      {
        heading: "Add Huye",
        paragraphs: [
          "The Ethnographic Museum in Huye holds one of Africa's finest ethnographic collections, and makes a good pair with the palace on the same day.",
        ],
      },
    ],
    facts: [],
    registry: [
      { label: "From Kigali", key: "kigali-nyanza-distance" },
      { label: "Museum hours", key: "national-museums-hours" },
    ],
    goodToKnow: [
      "The national museums open at noon on the last Saturday of the month, and close on 7 April, 25 December and 1 January.",
      "It is a natural stop on the way to Nyungwe National Park.",
    ],
    source: { name: "Visit Rwanda", url: "https://visitrwanda.com/interests/kings-palace/", checked: "2026-12-24" },
    moreSources: [
      { name: "the Rwanda Cultural Heritage Academy", url: "https://www.rwandaheritage.gov.rw/ishami-rishinzwe-guteza-imbere-inganda-zubuhanzi-na-ndangamuco", checked: "2026-12-24" },
    ],
    trips: /nyanza|king's palace/i,
  },
];

export const placePath = (place: Pick<Place, "id">) => `${DESTINATIONS_PATH}/${place.id}`;

/** Trips filed under the place, or that name it in their title, destination, activities or day-by-day plan. */
export function tripsToPlace<T extends Pick<CatalogueTour, "name" | "destination" | "activities" | "itinerary">>(place: Place, trips: T[]) {
  return trips.filter((trip) => trip.destination === place.name || place.trips.test([trip.name, trip.destination, ...trip.activities, trip.itinerary].join("\n")));
}

/** Every place, in the order most trips take them: what the menu, the homepage and /destinations list. */
export type DestinationCard = { id: string; name: string; title: string; region: string; intro: string; bestFor: string; href: string; image?: string; imageAlt?: string; position?: string };

const card = (item: Park, href: string): DestinationCard => ({
  id: item.id,
  name: item.name.replace(" National Park", ""),
  title: item.title,
  region: item.region,
  intro: item.intro,
  bestFor: item.bestFor,
  href,
  image: item.image,
  imageAlt: item.imageAlt,
  position: item.imagePosition,
});

const byId = new Map<string, DestinationCard>([
  ...parks.map((park) => [park.id, card(park, parkPath(park))] as const),
  ...places.map((place) => [place.id, card(place, placePath(place))] as const),
]);

export const destinationCards: DestinationCard[] = ["volcanoes", "akagera", "nyungwe", "lake-kivu", "kigali", "nyanza", "gishwati-mukura"].map((id) => byId.get(id)!);

/** The trips for any destination, park or not. */
export function tripsTo(id: string, trips: CatalogueTour[]) {
  const place = places.find((p) => p.id === id);
  return place ? tripsToPlace(place, trips) : tripsInPark(id, trips);
}
