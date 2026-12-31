import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../src/lib/db";
import { confirmNewsletter, leaveNewsletter, runNewsletter, subscribeNewsletter } from "../src/lib/newsletter";
import { buildSite } from "../src/lib/site-config";
import { NotificationDeliveryError } from "../src/lib/notification-worker";

/* Walks the newsletter through a local database with a stand-in for email: nothing is ever sent. */
const url = new URL(process.env.DATABASE_URL ?? "");
assert.ok(
  ["localhost", "127.0.0.1"].includes(url.hostname) && url.port === "54329" && process.env.NODE_ENV !== "production",
  "Use the project-local PostgreSQL database.",
);

const run = randomUUID().slice(0, 8);
const mail = (n: number) => `letter-${run}-${n}@example.test`;
const brand = buildSite(null);
const outbox: string[] = [];
const send = (async (to: string) => {
  outbox.push(to);
  return { id: "stub" };
}) as never;
const find = (email: string) => db.newsletterSubscriber.findUniqueOrThrow({ where: { email } });

async function main() {
  assert.equal(await db.newsletterDelivery.count({ where: { status: { in: ["PENDING", "SENDING"] } } }), 0, "Another newsletter is still queued here.");
  for (const n of [1, 2, 3]) await subscribeNewsletter(mail(n).toUpperCase(), "FOOTER", send, brand);
  assert.equal(outbox.length, 3);
  assert.equal((await find(mail(1))).confirmedAt, null, "Nobody is on the list before they confirm");

  assert.equal(await confirmNewsletter("x".repeat(32)), false);
  for (const n of [1, 2]) assert.equal(await confirmNewsletter((await find(mail(n))).token), true);
  await subscribeNewsletter(mail(1), "BLOG", send, brand);
  assert.equal(outbox.length, 3, "Someone on the list is not written to again");

  // An old sign-up that was never confirmed, tried again today, must survive the clean-up.
  await db.newsletterSubscriber.update({ where: { email: mail(3) }, data: { createdAt: new Date("2020-01-01") } });
  await subscribeNewsletter(mail(3), "FOOTER", send, brand);
  await runNewsletter({ send, brand, limit: 0 });
  await find(mail(3));

  const issue = await db.newsletterIssue.create({ data: { subject: `Check ${run}`, message: "Hello.", status: "SENDING" } });
  const people = [await find(mail(1)), await find(mail(2))];
  await db.newsletterDelivery.createMany({ data: people.map((p) => ({ issueId: issue.id, subscriberId: p.id })) });
  await leaveNewsletter(people[1]!.token);

  outbox.length = 0;
  const busy = (async () => {
    throw new NotificationDeliveryError("SMTP_TEMPORARY", true);
  }) as never;
  await runNewsletter({ send: busy, brand });
  await Promise.all([runNewsletter({ send, brand }), runNewsletter({ send, brand })]);
  await runNewsletter({ send, brand });
  assert.deepEqual(outbox, [mail(1)], "One letter each, and none to someone who left");
  assert.equal((await db.newsletterIssue.findUniqueOrThrow({ where: { id: issue.id } })).status, "SENT");
  console.log("PASS: newsletter sign-up, confirm, leave, retry and send-once");

  await db.newsletterDelivery.deleteMany({ where: { issueId: issue.id } });
  await db.newsletterIssue.delete({ where: { id: issue.id } });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.newsletterSubscriber.deleteMany({ where: { email: { startsWith: `letter-${run}-` } } }).catch(() => {});
    await db.$disconnect();
  });
