/**
 * A number is publishable only with the official page it was copied from
 * and the date that page was fetched. The recorded list stays empty until
 * that happens.
 *
 * Fetched on 2026-12-06 and not usable as a price source:
 * - https://visitrwanda.com/park-fees/ returned 404
 * - https://visitrwanda.com/interests/gorilla-trekking/ returned 404
 * - https://www.rdb.rw/ and https://www.rdb.rw/tourism returned 500
 * - https://www.migration.gov.rw/ did not answer
 * - https://visitrwanda.com/ loaded and did not state a park fee, visa fee,
 *   transfer price or fare
 */

export type PublishedFact = {
  id: string;
  label: string;
  value: number;
  unit: string;
  /** Sentence copied from the official page. */
  quote: string;
  sourceUrl: string;
  /** Calendar date the source page was fetched, YYYY-MM-DD. */
  verifiedAt: string;
};

const recorded: PublishedFact[] = [];

export function publishFact(input: Partial<PublishedFact>): PublishedFact | null {
  if (!input.id || !input.label || !input.unit || !input.quote) return null;
  if (typeof input.value !== "number" || !Number.isFinite(input.value)) return null;
  if (!input.sourceUrl || !input.verifiedAt) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.verifiedAt)) return null;
  let url: URL;
  try {
    url = new URL(input.sourceUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  return {
    id: input.id,
    label: input.label,
    value: input.value,
    unit: input.unit,
    quote: input.quote,
    sourceUrl: url.toString(),
    verifiedAt: input.verifiedAt,
  };
}

/** Facts that passed the registry. A row missing sourceUrl or verifiedAt is dropped. */
export function publishedFacts(): PublishedFact[] {
  return recorded.flatMap((fact) => {
    const published = publishFact(fact);
    return published ? [published] : [];
  });
}
