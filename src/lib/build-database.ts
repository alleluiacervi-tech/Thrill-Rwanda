/**
 * The website image is built with no database. The Dockerfile points
 * DATABASE_URL at 127.0.0.1:1 on purpose, so the image does not bake a copy
 * of the live catalogue. Pages that need the database render on the server,
 * where the real URL is set. A build that can reach Postgres skips this and
 * can still prerender.
 */
export function isBuildPlaceholderDatabase(url = process.env.DATABASE_URL ?? "") {
  return url.includes("@127.0.0.1:1/");
}

/**
 * Stops prerendering the current route. Next then serves that route on
 * request instead of failing the image build. No effect outside the
 * placeholder URL, and next/server is loaded only in that case so scripts
 * that share the database module never import it.
 */
export async function postponeWithoutDatabase() {
  if (!isBuildPlaceholderDatabase()) return;
  const { connection } = await import("next/server");
  await connection();
}

const PRERENDER_BAILOUT = "DYNAMIC_SERVER_USAGE";

/** True when a query stopped because the image build has no database. */
export function isPrerenderBailout(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "digest" in err &&
    (err as { digest?: unknown }).digest === PRERENDER_BAILOUT
  );
}

/** A real database failure is logged. The image-build bailout is expected, so it stays quiet. */
export function logDatabaseFallback(label: string, err: unknown) {
  if (isPrerenderBailout(err)) return;
  console.error(label, err);
}

/**
 * A query during the image build must not throw "can't reach the database"
 * and fail the deploy. The same signal `connection()` uses, so Next serves
 * the page on request. Caught reads (settings, legal) still fall back to the
 * built-in defaults. This is not `connection()` itself: that API is forbidden
 * inside `unstable_cache` and `generateStaticParams`, and both run queries.
 */
export function interruptPrerenderWithoutDatabase(): void {
  if (!isBuildPlaceholderDatabase()) return;
  const error = new Error(
    "Dynamic server usage: the image build has no database, so this page renders on request.",
  );
  (error as Error & { digest: string }).digest = PRERENDER_BAILOUT;
  throw error;
}
