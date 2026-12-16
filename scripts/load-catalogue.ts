import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { adapterFor } from "../src/lib/db-adapter";
import { signatureTrips, temberaEditions, type TripSeed } from "./catalogue/trips";
import { TEMBERA_SINGLE_PRICE } from "../src/lib/tembera";

/**
 * Loads Thrill Rwanda's signature trips and Tembera i Wacu editions
 * (scripts/catalogue/trips.ts) into the database, under the in-house
 * provider. Safe to run more than once: trips are matched by slug and
 * updated in place, dates are added, never removed.
 *
 *   npm run catalogue:load -- --owner-email=you@thrillrwanda.com
 *
 * A new trip is saved published but NOT approved, so nothing goes on sale
 * until an administrator checks it and approves it in Admin > Launch. That
 * keeps the rule that no price reaches the public without a person's check.
 * A trip already approved keeps its approval when it is loaded again.
 *
 *   --owner-email=EMAIL  the account that owns the in-house provider, used
 *                        only when the provider does not exist yet
 *   --approve-local      local databases only: approve everything at once,
 *                        stamped as local, to see the site as it will look
 *   --refresh            also overwrite trips that already exist with the
 *                        catalogue file. Without it, a trip already in the
 *                        database is left exactly as Admin edited it (price,
 *                        itinerary, photos); only missing trips and dates are added.
 */

const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k!, v ?? "true"] as const;
  }),
);

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("DIRECT_URL / DATABASE_URL not set");
const host = new URL(connectionString).hostname;
const local = ["localhost", "127.0.0.1", "::1"].includes(host);
const approveLocal = args.has("approve-local");
const refresh = args.has("refresh");
if (approveLocal && !local) {
  console.error(`Refusing --approve-local on ${host}: approve offers in Admin > Launch on a real database.`);
  process.exit(1);
}

const db = new PrismaClient({ adapter: adapterFor(connectionString) });
const LOCAL_STAMP = "LOCAL CATALOGUE PREVIEW: not a real approval (scripts/load-catalogue.ts --approve-local)";
const DAY_MS = 86_400_000;

async function inHouseProvider() {
  const existing = await db.provider.findFirst({
    where: { OR: [{ slug: "thrill-rwanda" }, { businessName: { in: ["Thrill Rwanda", "Thrill Rwanda In-House"] } }] },
    select: { id: true, businessName: true },
  });
  if (existing) return existing;
  const email = args.get("owner-email");
  if (!email) {
    console.error("No in-house provider yet. Run again with --owner-email=<the account that should own Thrill Rwanda's own trips>.");
    process.exit(1);
  }
  const user = await db.user.findUnique({ where: { email: email.toLowerCase() }, select: { id: true } });
  if (!user) {
    console.error(`No account with ${email}. Create it (sign up or Admin > Users) and run again.`);
    process.exit(1);
  }
  return db.provider.create({
    data: {
      userId: user.id,
      businessName: "Thrill Rwanda",
      slug: "thrill-rwanda",
      kind: "TOUR",
      kinds: ["TOUR"],
      status: "VERIFIED",
      verifiedAt: new Date(),
      about: "Thrill Rwanda's own trips, run by the Kigali travel desk.",
      city: "Kigali",
    },
    select: { id: true, businessName: true },
  });
}

async function load(trip: TripSeed, providerId: string) {
  const [priceMinor, priceResidentMinor, priceNonResidentMinor] = trip.prices;
  const content = {
    providerId,
    name: trip.name,
    destination: trip.destination,
    parks: trip.parks ?? [],
    description: trip.description,
    pickupInfo: trip.pickupInfo,
    collection: trip.collection,
    series: trip.series ?? null,
    tier: trip.tier ?? null,
    durationDays: trip.durationDays,
    maxParticipants: trip.maxParticipants,
    currency: trip.currency,
    priceMinor,
    priceResidentMinor,
    priceNonResidentMinor,
    priceChildMinor: trip.priceChild ?? null,
    singleSupplementMinor: trip.singleSupplement ?? null,
    // Tembera i Wacu has one price: no residency, child or single-room rates.
    ...(trip.collection === "TEMBERA" ? TEMBERA_SINGLE_PRICE : {}),
    depositPercent: trip.depositPercent ?? null,
    instalments: trip.instalments ?? 0,
    minToRun: trip.minToRun ?? null,
    activities: trip.activities,
    images: trip.images,
    itinerary: trip.itinerary.join("\n"),
    suitability: trip.suitability,
    inclusions: trip.inclusions,
    exclusions: trip.exclusions,
    fixedDepartures: !!trip.departures?.length,
    enquiryOnly: false,
    isPublished: true,
  };
  const before = await db.tour.findUnique({ where: { slug: trip.slug }, select: { offerApproval: true } });
  const tour = await db.tour.upsert({
    where: { slug: trip.slug },
    // A trip already on sale stays on sale: re-running never takes the menu off the site.
    // Admin's edits win: an existing trip is only rewritten from the file with --refresh.
    update: { ...(refresh ? content : {}), ...(approveLocal ? { offerApproval: LOCAL_STAMP } : {}) },
    create: { slug: trip.slug, ...content, offerApproval: approveLocal ? LOCAL_STAMP : null },
    select: { id: true },
  });

  // A year of calendar, one seat per traveller, as the tour form opens it.
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
  await db.availability.createMany({
    data: Array.from({ length: 400 }, (_, i) => ({
      serviceType: "TOUR" as const,
      resourceId: tour.id,
      day: new Date(today.getTime() + i * DAY_MS),
      unitsTotal: trip.maxParticipants,
    })),
    skipDuplicates: true,
  });
  if (refresh || !before) {
    await db.availability.updateMany({
      where: { serviceType: "TOUR", resourceId: tour.id },
      data: { unitsTotal: trip.maxParticipants },
    });
  }

  let dates = 0;
  for (const d of trip.departures ?? []) {
    const startsOn = new Date(`${d.startsOn}T00:00:00Z`);
    if (startsOn < today) continue;
    await db.tourDeparture.upsert({
      where: { tourId_startsOn: { tourId: tour.id, startsOn } },
      update: { note: d.note ?? null },
      create: { tourId: tour.id, startsOn, note: d.note ?? null },
    });
    dates++;
  }
  return { wasApproved: !!before?.offerApproval, dates };
}

async function main() {
  const provider = await inHouseProvider();
  console.log(`Loading the catalogue under ${provider.businessName}…`);
  let waiting = 0;
  for (const trip of [...signatureTrips, ...temberaEditions]) {
    const { wasApproved, dates } = await load(trip, provider.id);
    if (!wasApproved && !approveLocal) waiting++;
    console.log(`  ${trip.name}${trip.tier ? ` (${trip.tier})` : ""}, ${trip.durationDays} ${trip.durationDays === 1 ? "day" : "days"}${dates ? `, ${dates} dates` : ""}`);
  }
  console.log(
    approveLocal
      ? "Done. Approved as a local preview."
      : `Done. ${waiting} trips wait for approval: check their prices, then approve each in Admin > Launch.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
