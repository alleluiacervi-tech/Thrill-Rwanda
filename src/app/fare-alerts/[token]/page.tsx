import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { Container } from "@/components/ui/primitives";
import { FareAlertManage } from "@/components/booking/fare-alert-manage";
import { db } from "@/lib/db";
import { alertPlace } from "@/lib/fare-alerts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fare alert", robots: { index: false, follow: false } };

/** Confirm or stop one fare alert. The token is the only key; the page shows the route, never the address. */
export default async function FareAlertPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ stop?: string }>;
}) {
  const [{ token }, { stop }] = await Promise.all([params, searchParams]);
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const alert = await db.fareAlert.findUnique({ where: { token }, select: { destination: true, confirmedAt: true, stoppedAt: true } });
  if (!alert) notFound();
  const place = alertPlace(alert.destination);
  const mode = stop === "1" || alert.confirmedAt ? "stop" : "confirm";
  return (
    <PageShell>
      <section className="py-16 sm:py-20 lg:py-24">
        <Container className="max-w-xl">
          <h1 className="text-display-sm">Fare alert: Kigali to {place?.city ?? alert.destination}</h1>
          <FareAlertManage token={token} mode={alert.stoppedAt ? "stopped" : mode} />
        </Container>
      </section>
    </PageShell>
  );
}
