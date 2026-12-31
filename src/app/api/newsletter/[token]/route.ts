import { leaveNewsletter } from "@/lib/newsletter";

export const dynamic = "force-dynamic";

/** The mail app's own Unsubscribe button (RFC 8058): a POST from Gmail, Yahoo or Apple Mail, with no page and no sign-in. */
export async function POST(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const done = await leaveNewsletter((await params).token);
  return new Response(null, { status: done ? 200 : 404 });
}

/** Older mail apps open the address instead: send them to the page with the button. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return new Response(null, { status: 303, headers: { Location: `/newsletter/${encodeURIComponent(token)}?leave=1` } });
}
