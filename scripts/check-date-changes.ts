/**
 * Exercises flight date changes against a disposable local database: the
 * traveller's request, the desk's price, approval with its own payment case,
 * requoting, payment, the paid sweep, completion, withdrawal and decline.
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { Pool } from "pg";

async function main() {
  const root = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(["127.0.0.1", "localhost"].includes(root.hostname) && root.port === "54329" &&
    root.pathname === "/thrill_rwanda" && process.env.NODE_ENV !== "production",
  "Start the project-local PostgreSQL instance before running this test.");
  const dbName = `thrill_datechange_test_${randomUUID().replaceAll("-", "")}`;
  const adminPool = new Pool({ connectionString: root.href });
  const local = new URL(root.href);
  local.pathname = `/${dbName}`;
  let created = false;
  let disconnect: (() => Promise<void>) | undefined;
  try {
    await adminPool.query(`CREATE DATABASE "${dbName}"`);
    created = true;
    Object.assign(process.env, {
      DATABASE_URL: local.href, DIRECT_URL: local.href, APP_ENV: "test", VERCEL_ENV: "", RESEND_API_KEY: "",
      BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || "date-change-check-secret-0123456789abcdef",
    });
    const migrate = () => spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { encoding: "utf8", env: process.env });
    let migration = migrate();
    if (migration.status !== 0 && /pg_trgm/.test(migration.stdout + migration.stderr)) {
      // Some local PostgreSQL packages ship extension controls without their install scripts.
      // Clone the local database's schema instead (it already has pg_trgm) and empty every table.
      await adminPool.query(`DROP DATABASE "${dbName}" WITH (FORCE)`);
      await adminPool.query(`CREATE DATABASE "${dbName}" TEMPLATE "${root.pathname.slice(1)}"`).catch((error: Error) => {
        throw new Error(`Could not copy the local database (${error.message}). Stop the dev server, then run this check again.`);
      });
      const fresh = new Pool({ connectionString: local.href });
      const { rows } = await fresh.query<{ name: string }>("SELECT quote_ident(tablename) AS name FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'");
      // Append-only guards are triggers; this copy is thrown away, so they are suspended for the wipe.
      const client = await fresh.connect();
      await client.query("SET session_replication_role = replica");
      if (rows.length) await client.query(`TRUNCATE ${rows.map((r) => r.name).join(", ")} CASCADE`);
      client.release();
      await fresh.end();
      migration = migrate();
    }
    assert.equal(migration.status, 0, migration.stderr || "Could not migrate the disposable database.");
    const { db } = await import("../src/lib/db");
    disconnect = () => db.$disconnect();
    const D = await import("../src/lib/date-changes");
    const T = await import("../src/lib/ticketing");
    const { journeys } = await import("../src/lib/date-change-rules");

    /* ---- an issued return trip, Kigali to Nairobi and back, a month from now */
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
    const out = day(30), back = day(40), later = day(47);
    const sales = await db.user.create({ data: { email: "sales@example.invalid", fullName: "Fixture Sales", staffRole: "SALES" } });
    const otherSales = await db.user.create({ data: { email: "sales2@example.invalid", fullName: "Other Sales", staffRole: "SALES" } });
    const guest = await db.user.create({ data: { email: "guest@example.invalid", fullName: "Fixture Guest" } });
    const viewer = await db.user.create({ data: { email: "viewer@example.invalid", fullName: "View Only" } });
    const stranger = await db.user.create({ data: { email: "stranger@example.invalid", fullName: "Other Guest" } });
    await db.siteSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
    await db.legalDocument.upsert({ where: { slug: "privacy" }, update: {}, create: { slug: "privacy", title: "Privacy", body: "x", version: 3 } }).catch(() => null);

    const enquiry = await db.enquiry.create({ data: {
      submissionKey: randomUUID(), fingerprint: "fixture", contactKey: "fixture-contact", reference: `TRQ-${randomUUID()}`, service: "FLIGHT",
      name: "Jean Mugisha", phone: "+250788123456", email: "jean@example.invalid", replyChannel: "EMAIL", consentVersion: "v", consentText: "t",
      privacyVersion: 1, status: "CONFIRMED", ownerId: sales.id, details: { adults: 2, children: 0, infants: 0, tripType: "RETURN" },
    } });
    const ref = enquiry.reference;
    await db.clientCaseAccess.create({ data: { enquiryId: enquiry.id, userId: guest.id, canAccept: true } });
    await db.clientCaseAccess.create({ data: { enquiryId: enquiry.id, userId: viewer.id, canAccept: false } });
    const seg = (airline: string, flightNumber: string, origin: string, destination: string, date: string, dep: string, arr: string) =>
      ({ airline, flightNumber, origin, destination, departLocal: `${date}T${dep}`, arriveLocal: `${date}T${arr}`, cabin: "ECONOMY", bookingClass: "Y", terminal: "" });
    await db.flightTicketing.create({ data: {
      enquiryId: enquiry.id, status: "ISSUED", partner: "FX-Port", pnr: "AB12CD", externalProvider: "FXPORT", externalOrderId: "ord_fixture",
      issuedAt: new Date(), deliveredAt: new Date(), createdById: sales.id,
      options: { create: [{ position: 0, label: "RwandAir Economy", currency: "USD", totalMinor: 64000, changeRule: "Changes allowed for a fee", refundRule: "Non-refundable", validUntil: new Date(), selected: true,
        segments: { create: [
          { position: 0, ...seg("WB", "450", "KGL", "NBO", out, "09:15", "10:40") },
          { position: 1, ...seg("WB", "451", "NBO", "KGL", back, "18:00", "19:25") },
        ] } }] },
      passengers: { create: [
        { position: 0, kind: "ADULT", title: "MR", givenNames: "JEAN", surname: "MUGISHA", ticketNumber: "4592345678901" },
        { position: 1, kind: "ADULT", title: "MS", givenNames: "MARIE", surname: "UWASE", ticketNumber: "4592345678902" },
      ] },
    } });
    const file = () => db.flightTicketing.findUniqueOrThrow({
      where: { enquiryId: enquiry.id },
      include: { options: { include: { segments: { orderBy: { position: "asc" } } } }, passengers: { orderBy: { position: "asc" } }, requests: { orderBy: { number: "asc" } } },
    });
    const version = async () => (await file()).version;
    const ask = { reference: ref, journey: 1, newDate: later, flexibility: "ONE_DAY" as const, timeOfDay: "EVENING" as const, passengerIds: [], note: "Staying for a wedding" };

    /* ---- the traveller asks */
    await assert.rejects(D.requestDateChange(stranger.id, ask), /unavailable/, "A stranger cannot see the trip");
    await assert.rejects(D.requestDateChange(guest.id, { ...ask, newDate: back }), /already have/);
    await assert.rejects(D.requestDateChange(guest.id, { ...ask, newDate: day(500) }), /valid until/);
    await assert.rejects(D.requestDateChange(guest.id, { ...ask, journey: 0, newDate: day(45) }), /both flights must change/);
    const number = await D.requestDateChange(guest.id, ask);
    assert.equal(number, 1);
    await assert.rejects(D.requestDateChange(guest.id, ask), /already an open date change/);
    let request = (await file()).requests[0]!;
    assert.equal(request.kind, "DATE_CHANGE");
    assert.equal(request.passengerIds.length, 2, "No travellers ticked means everyone");
    assert.match(request.description, /^Return · Nairobi to Kigali: move from/);
    assert.equal(await db.notification.count({ where: { userId: sales.id, title: "Date change requested" } }), 1, "The desk is told");
    // The generic handler cannot complete a date change without its payment.
    await assert.rejects(T.updateServiceRequest(sales.id, { reference: ref, version: await version(), requestId: request.id, status: "APPROVED", evidence: "", resolution: "", feeMinor: 0, refundMinor: 0, tickets: [] }), /own panel/);

    /* ---- the desk asks the supplier and prices it */
    await assert.rejects(D.markSupplierAsked(otherSales.id, { reference: ref, version: await version(), requestId: request.id, supplierCase: "" }), /owner|unavailable/);
    await D.markSupplierAsked(sales.id, { reference: ref, version: await version(), requestId: request.id, supplierCase: "FXP-881" });
    assert.equal(D.detailsOf((await file()).requests[0]!)?.supplierCase, "FXP-881");
    const newFlight = [seg("WB", "451", "NBO", "KGL", later, "18:00", "19:25")] as never[];
    const price = { reference: ref, requestId: request.id, supplierCurrency: "USD" as const, changeFeeMinor: 7500, fareDifferenceMinor: 12000, serviceFeeRwf: 15000, validUntil: new Date(Date.now() + 6 * 3_600_000), note: "Evening flight on the date you asked for.", segments: newFlight };
    await assert.rejects(D.quoteDateChange(sales.id, { ...price, version: await version() }), /dollar to franc rate/, "Dollars need a current rate");
    await db.siteSettings.update({ where: { id: 1 }, data: { flightUsdRwf: 1400, flightRateSetAt: new Date(), flightFxBufferPercent: 2 } });
    await assert.rejects(D.quoteDateChange(sales.id, { ...price, version: await version(), segments: [seg("WB", "451", "NBO", "EBB", later, "18:00", "19:25")] as never[] }), /arrive at KGL/);
    await assert.rejects(D.quoteDateChange(sales.id, { ...price, version: await version(), validUntil: new Date(Date.now() + 60_000) }), /15 minutes/);
    await D.quoteDateChange(sales.id, { ...price, version: await version() });
    request = (await file()).requests[0]!;
    assert.equal(request.status, "QUOTED");
    assert.equal(D.quoteOf(request)?.totalMinor, 107_100 + 171_400 + 15_000);
    assert.equal(await db.notificationJob.count({ where: { enquiryId: enquiry.id, dedupeKey: `date-change:${request.id}:quote:1` } }), 1, "The client is emailed the price");
    const seen = await D.clientDateChanges([request]);
    assert.equal(seen[0]!.stage, "PRICE_READY");
    assert.ok(!("supplierChangeFeeMinor" in (seen[0]!.quote as object)), "Supplier amounts stay with the desk");

    /* ---- the traveller approves; a payment case is made */
    const context = { ip: "127.0.0.1", userAgent: "check" };
    await assert.rejects(D.acceptDateChange(viewer.id, { reference: ref, requestId: request.id, round: 1, signedName: "View Only" }, context), /not approve/);
    await assert.rejects(D.acceptDateChange(guest.id, { reference: ref, requestId: request.id, round: 2, signedName: "Jean Mugisha" }, context), /replaced/);
    const first = await D.acceptDateChange(guest.id, { reference: ref, requestId: request.id, round: 1, signedName: "Jean Mugisha" }, context);
    assert.match(first.payPath ?? "", /^\/pay\/[\w-]{43}$/);
    const again = await D.acceptDateChange(guest.id, { reference: ref, requestId: request.id, round: 1, signedName: "Jean Mugisha" }, context);
    assert.equal(again.payPath, first.payPath, "Approving twice gives the same payment link");
    request = (await file()).requests[0]!;
    const pay1 = await db.enquiry.findUniqueOrThrow({ where: { id: request.paymentEnquiryId! }, include: { financialCase: { include: { paymentInvoice: { include: { link: true } } } }, quoteAcceptance: true } });
    assert.equal(pay1.service, "FLIGHT_CHANGE");
    assert.equal(pay1.reference, `${ref}-DC1`);
    assert.equal(pay1.financialCase?.requiredFundingMinor, 293_500);
    assert.equal(pay1.financialCase?.paymentInvoice?.totalMinor, 293_500);
    assert.ok(pay1.quoteAcceptance, "The approval is recorded on the payment case");
    assert.equal(D.payPath(request, false), first.payPath);

    /* ---- the airline changes its price: the desk requotes, the first case closes */
    await D.quoteDateChange(sales.id, { ...price, version: await version(), fareDifferenceMinor: 15000 });
    request = (await file()).requests[0]!;
    assert.equal(D.quoteOf(request)?.round, 2);
    assert.equal(request.paymentEnquiryId, null);
    const closed = await db.enquiry.findUniqueOrThrow({ where: { id: pay1.id }, include: { financialCase: { include: { paymentInvoice: { include: { link: true } } } } } });
    assert.equal(closed.status, "CANCELLED");
    assert.ok(closed.financialCase?.paymentInvoice?.link?.revokedAt, "The old link stops working");
    const second = await D.acceptDateChange(guest.id, { reference: ref, requestId: request.id, round: 2, signedName: "Jean Mugisha" }, context);
    assert.notEqual(second.payPath, first.payPath);
    request = (await file()).requests[0]!;
    const pay2 = await db.enquiry.findUniqueOrThrow({ where: { id: request.paymentEnquiryId! }, include: { financialCase: { include: { paymentInvoice: true } } } });
    assert.equal(pay2.reference, `${ref}-DC1-2`);

    /* ---- nothing moves until the money is verified */
    const complete = { reference: ref, requestId: request.id, evidence: "FX-Port confirmed the exchange, new tickets in case FXP-881.", keepTickets: false, tickets: [] as { passengerId: string; ticketNumber: string }[], segments: newFlight };
    await assert.rejects(D.completeDateChange(sales.id, { ...complete, version: await version() }), /approved and paid/);
    assert.deepEqual(await D.sweepPaidDateChanges(), { checked: 1, moved: 0 });
    await db.collectionAttempt.create({ data: {
      invoiceId: pay2.financialCase!.paymentInvoice!.id, environment: "sandbox", provider: "urubuto", merchantCode: "m", serviceCode: "s",
      merchantReference: randomUUID(), amountMinor: pay2.financialCase!.paymentInvoice!.totalMinor, currency: "RWF", method: "MTN_MOMO",
      status: "SUCCESSFUL", verifiedAt: new Date(), nextCheckAt: new Date(), expiresAt: new Date(Date.now() + 600_000),
    } });
    assert.deepEqual(await D.sweepPaidDateChanges(), { checked: 1, moved: 1 });
    assert.deepEqual(await D.sweepPaidDateChanges(), { checked: 0, moved: 0 }, "The sweep acts once");
    request = (await file()).requests[0]!;
    assert.equal(request.status, "APPROVED");
    assert.equal((await D.clientDateChanges([request]))[0]!.stage, "PAID");
    assert.equal(await db.notification.count({ where: { userId: sales.id, title: "Date change paid" } }), 1);
    await assert.rejects(D.withdrawDateChange(guest.id, { reference: ref, requestId: request.id }), /no longer be withdrawn/);

    /* ---- the supplier reissues; the desk completes */
    const [p1, p2] = (await file()).passengers;
    await assert.rejects(D.completeDateChange(sales.id, { ...complete, version: await version(), tickets: [{ passengerId: p1!.id, ticketNumber: "4592345679901" }] }), /each traveller/);
    await assert.rejects(D.completeDateChange(sales.id, { ...complete, version: await version(), segments: [seg("WB", "451", "NBO", "KGL", day(29), "18:00", "19:25")] as never[] }), /leaves before/);
    await D.completeDateChange(sales.id, { ...complete, version: await version(), tickets: [{ passengerId: p1!.id, ticketNumber: "459 2345679901" }, { passengerId: p2!.id, ticketNumber: "4592345679902" }] });
    const done = await file();
    request = done.requests[0]!;
    assert.equal(request.status, "COMPLETED");
    assert.deepEqual(done.options[0]!.segments.map((s) => s.departLocal), [`${out}T09:15`, `${later}T18:00`], "Only the return moved");
    assert.equal(done.passengers[0]!.ticketNumber, "4592345679901");
    assert.deepEqual(done.passengers[0]!.previousTickets, ["4592345678901"], "The old ticket stays in the history");
    assert.ok(done.deliveredAt, "Emailed clients get the new itinerary at once");
    assert.equal(await db.notificationJob.count({ where: { enquiryId: enquiry.id, dedupeKey: `date-change:${request.id}:done` } }), 1);
    assert.equal((await db.enquiry.findUniqueOrThrow({ where: { id: pay2.id } })).status, "CONFIRMED");
    assert.equal(journeys(done.options[0]!.segments).length, 2);

    /* ---- a second change: withdrawn by the traveller before paying */
    await D.requestDateChange(guest.id, { ...ask, newDate: day(50) });
    request = (await file()).requests.at(-1)!;
    await D.quoteDateChange(sales.id, { ...price, requestId: request.id, version: await version(), segments: [seg("WB", "451", "NBO", "KGL", day(50), "18:00", "19:25")] as never[] });
    await D.acceptDateChange(guest.id, { reference: ref, requestId: request.id, round: 1, signedName: "Jean Mugisha" }, context);
    request = (await file()).requests.at(-1)!;
    await D.withdrawDateChange(guest.id, { reference: ref, requestId: request.id });
    assert.equal((await file()).requests.at(-1)!.status, "WITHDRAWN");
    assert.equal((await db.enquiry.findUniqueOrThrow({ where: { id: request.paymentEnquiryId! } })).status, "CANCELLED");

    /* ---- a third: paid, then the airline refuses; Finance is told to refund */
    await D.requestDateChange(guest.id, { ...ask, newDate: day(52) });
    request = (await file()).requests.at(-1)!;
    await D.quoteDateChange(sales.id, { ...price, requestId: request.id, version: await version(), segments: [seg("WB", "451", "NBO", "KGL", day(52), "18:00", "19:25")] as never[] });
    await D.acceptDateChange(guest.id, { reference: ref, requestId: request.id, round: 1, signedName: "Jean Mugisha" }, context);
    request = (await file()).requests.at(-1)!;
    const invoice = await db.paymentInvoice.findFirstOrThrow({ where: { financialCase: { enquiryId: request.paymentEnquiryId! } } });
    await db.collectionAttempt.create({ data: {
      invoiceId: invoice.id, environment: "sandbox", provider: "urubuto", merchantCode: "m", serviceCode: "s", merchantReference: randomUUID(),
      amountMinor: invoice.totalMinor, currency: "RWF", method: "MTN_MOMO", status: "SUCCESSFUL", verifiedAt: new Date(), nextCheckAt: new Date(), expiresAt: new Date(Date.now() + 600_000),
    } });
    await assert.rejects(D.declineDateChange(sales.id, { reference: ref, version: await version(), requestId: request.id, reason: "No" }), /why/);
    await D.declineDateChange(sales.id, { reference: ref, version: await version(), requestId: request.id, reason: "The airline no longer has seats on any evening flight that week." });
    assert.equal((await file()).requests.at(-1)!.status, "REJECTED");
    const review = await db.enquiryActivity.findFirst({ where: { enquiryId: enquiry.id, kind: "TICKETING_REFUND_REVIEW" } });
    assert.match(review?.body ?? "", /must refund RWF/);

    /* ---- a free change is approved without payment */
    await D.requestDateChange(guest.id, { ...ask, newDate: day(53) });
    request = (await file()).requests.at(-1)!;
    await D.quoteDateChange(sales.id, { ...price, requestId: request.id, version: await version(), supplierCurrency: "RWF", changeFeeMinor: 0, fareDifferenceMinor: 0, serviceFeeRwf: 0, segments: [seg("WB", "451", "NBO", "KGL", day(53), "18:00", "19:25")] as never[] });
    const free = await D.acceptDateChange(guest.id, { reference: ref, requestId: request.id, round: 1, signedName: "Jean Mugisha" }, context);
    assert.equal(free.payPath, null);
    request = (await file()).requests.at(-1)!;
    assert.equal(request.status, "APPROVED");
    assert.equal(request.paymentEnquiryId, null);
    await D.completeDateChange(sales.id, { reference: ref, version: await version(), requestId: request.id, evidence: "Airline revalidated the ticket at no charge.", keepTickets: true, tickets: [], segments: [seg("WB", "451", "NBO", "KGL", day(53), "18:00", "19:25")] as never[] });
    assert.equal((await file()).passengers[0]!.ticketNumber, "4592345679901", "Revalidated tickets keep their numbers");

    console.log("Date changes: request, price, approve, requote, pay, sweep, complete, withdraw, decline and free change all behave.");
  } finally {
    await disconnect?.();
    if (created) await adminPool.query(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
    await adminPool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
