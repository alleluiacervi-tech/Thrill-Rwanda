import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
import { clientScope } from "@/lib/client-portal";
import { FxportProvider } from "@/lib/fxport/client";
import { fxportConfig } from "@/lib/fxport/config";

export async function GET(_request: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await requireUser(`/account/enquiries/${encodeURIComponent(reference)}/trip`);
  const row = await db.enquiry.findFirst({
    where: { reference, service: "FLIGHT", ...clientScope(user.id) },
    select: { flightTicketing: { select: { status: true, externalProvider: true, externalOrderId: true } } },
  });
  const file = row?.flightTicketing;
  if (!file || file.externalProvider !== "FXPORT" || !file.externalOrderId || !["ISSUED", "CLOSED"].includes(file.status)) {
    return new Response("Ticket unavailable", { status: 404 });
  }
  const config = fxportConfig();
  if (!config.ok || config.mode !== "live") return new Response("Ticket service unavailable", { status: 503 });
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  try {
    const location = await new FxportProvider(config).ticketDocument(file.externalOrderId);
    if (location) return new Response(null, { status: 303, headers: { ...headers, Location: location } });
    return new Response("The supplier PDF is still pending. Your itinerary is available from your trip page.", { status: 404, headers });
  } catch {
    return new Response("Ticket service unavailable. Your itinerary is available from your trip page.", { status: 503, headers });
  }
}
