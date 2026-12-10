/**
 * Guides (brief §9.6): the best answer on the web to one question, every
 * number from the facts registry with its source and the day it was read.
 *
 * A guide is written as data, one file each in src/lib/guide-content. Its
 * text never holds a digit: a figure is written as a token, `{fact-key}`,
 * and filled from the registry when the page renders (guides.test.ts fails
 * on a digit typed into the prose). So a number cannot be published without
 * a source. When a critical fact expires, the sentence, list item or table
 * row that states it is left out. If the answer at the top or the fee table
 * needs that fact, the guide is also noindex until the source is read again.
 *
 * Tokens: `{key}` the value, `{key:date}` the day it was read, `{key:until}`
 * the last day it is valid, `{key:review}` the day it must be read again,
 * `{key:note}` the note, `{key:if}` nothing: it ties a sentence to a fact it
 * rests on without printing it. Links: `[label](/path)` or `[label](https://…)`.
 */
import { fact, factDate, factValue, type Fact } from "@/lib/facts";
import type { OgPhoto } from "@/lib/seo";
import { akageraFees } from "@/lib/guide-content/akagera-fees";
import { arrivingAtKigaliAirport } from "@/lib/guide-content/arriving-at-kigali-airport";
import { bestTimeToVisit } from "@/lib/guide-content/best-time-to-visit";
import { gorillaPermitPrice } from "@/lib/guide-content/gorilla-permit-price";
import { howManyDays } from "@/lib/guide-content/how-many-days";
import { howToBookGorillaPermit } from "@/lib/guide-content/how-to-book-gorilla-permit";
import { isRwandaSafe } from "@/lib/guide-content/is-rwanda-safe";
import { lakeKivu } from "@/lib/guide-content/lake-kivu";
import { nyungwePrices } from "@/lib/guide-content/nyungwe-prices";
import { rwandaOrUganda } from "@/lib/guide-content/rwanda-or-uganda";
import { thingsToDoInKigali } from "@/lib/guide-content/things-to-do-in-kigali";
import { tripCost } from "@/lib/guide-content/trip-cost";
import { visaOnArrival } from "@/lib/guide-content/visa-on-arrival";
import { whatToWear } from "@/lib/guide-content/what-to-wear";

export type GuideBlock =
  | { p: string }
  | { list: string[] }
  | { steps: string[] }
  | { table: { head: string[]; rows: string[][] } }
  /** A fact's sentence as its source wrote it, with the source and the day it was read. */
  | { quote: string };

export type GuideSection = { heading: string; blocks: GuideBlock[] };

export const GUIDE_GROUPS = ["Before you decide", "Permits and park fees", "Planning the trip", "Once you are here"] as const;
export type GuideGroup = (typeof GUIDE_GROUPS)[number];

export type GuideContent = {
  slug: string;
  title: string;
  /** Shown before the title in the preview image. */
  kicker: string;
  description: string;
  group: GuideGroup;
  photo?: OgPhoto;
  /** The direct answer, first on the page. */
  answer: string;
  /** Fees shown in the "who pays what" table under the answer. */
  tableKeys?: string[];
  sections: GuideSection[];
  /** Questions people ask in search, each answered in a sentence or two. */
  questions?: { q: string; a: string }[];
  /** Facts the prose relies on without printing a figure (a rule, a place). They are listed under Sources. */
  sourceKeys?: string[];
  /** At least two pages where the reader can book (brief §6.5). */
  bookable: { href: string; label: string }[];
  /** Other guides to read next, by slug. */
  related?: string[];
  /** First published on the site, YYYY-MM-DD. */
  published: string;
};

export type Guide = GuideContent & {
  /** Every fact the guide uses, from its tokens, quotes, table and sourceKeys. */
  factKeys: string[];
  /** The facts its answer and fee table state: without one of these the guide is not indexable. */
  requiredKeys: string[];
};

const TOKEN = /\{([a-z0-9-]+)(?::(date|until|review|note|if))?\}/g;
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Every string a guide shows, in page order. */
export function guideStrings(guide: GuideContent): string[] {
  const out = [guide.answer];
  for (const section of guide.sections) {
    out.push(section.heading);
    for (const block of section.blocks) {
      if ("p" in block) out.push(block.p);
      else if ("list" in block) out.push(...block.list);
      else if ("steps" in block) out.push(...block.steps);
      else if ("table" in block) out.push(...block.table.head, ...block.table.rows.flat());
    }
  }
  for (const item of guide.questions ?? []) out.push(item.q, item.a);
  return out;
}

export const tokenKeys = (text: string) => [...text.matchAll(TOKEN)].map((match) => match[1]!);

function factKeysOf(guide: GuideContent): string[] {
  const keys = new Set<string>(guide.tableKeys ?? []);
  for (const text of guideStrings(guide)) for (const key of tokenKeys(text)) keys.add(key);
  for (const section of guide.sections) for (const block of section.blocks) if ("quote" in block) keys.add(block.quote);
  for (const key of guide.sourceKeys ?? []) keys.add(key);
  return [...keys];
}

const guide = (content: GuideContent): Guide => ({
  ...content,
  factKeys: factKeysOf(content),
  requiredKeys: [...new Set([...tokenKeys(content.answer), ...(content.tableKeys ?? [])])],
});

export const GUIDES: Guide[] = [
  isRwandaSafe,
  bestTimeToVisit,
  whatToWear,
  gorillaPermitPrice,
  howToBookGorillaPermit,
  rwandaOrUganda,
  akageraFees,
  nyungwePrices,
  visaOnArrival,
  howManyDays,
  tripCost,
  lakeKivu,
  arrivingAtKigaliAirport,
  thingsToDoInKigali,
].map(guide);

export const guideBySlug = (slug: string) => GUIDES.find((item) => item.slug === slug);
export const guidePath = (item: Pick<Guide, "slug">) => `/guides/${item.slug}`;

export type ResolvedGuide = {
  guide: Guide;
  /** The facts it may state now. */
  facts: Fact[];
  /** Facts withheld today: what they stated is left off the page. */
  withheld: string[];
  /** Withheld facts the answer or the fee table needs: the reason it is noindex. */
  missing: string[];
  index: boolean;
  lastVerified: string | null;
};

/** A guide with the facts it may state now. */
export function resolveGuide(guide: Guide, now: Date): ResolvedGuide {
  const facts: Fact[] = [];
  const withheld: string[] = [];
  for (const key of guide.factKeys) {
    const found = fact(key, now);
    if (found) facts.push(found);
    else withheld.push(key);
  }
  const missing = withheld.filter((key) => guide.requiredKeys.includes(key));
  const lastVerified = facts.map((f) => f.verifiedAt).sort().at(-1) ?? null;
  return { guide, facts, withheld, missing, index: missing.length === 0 && guide.bookable.length >= 2, lastVerified };
}

/** What a token prints. Null when the fact is withheld or has no such field. */
function tokenText(found: Fact | undefined, field: string | undefined): string | null {
  if (!found) return null;
  if (field === "if") return "";
  if (field === "date") return factDate(found.verifiedAt);
  if (field === "review") return factDate(found.reviewBy);
  if (field === "until") return found.validTo ? factDate(found.validTo) : null;
  if (field === "note") return found.note ?? null;
  return factValue(found);
}

export type TextPart = { text: string } | { text: string; href: string };

/**
 * A guide string as the parts a page prints: plain text and links, with every
 * token filled. Null when a fact it needs is withheld, so the sentence is not shown.
 */
export function textParts(text: string, facts: Fact[]): TextPart[] | null {
  let missing = false;
  const filled = text.replace(TOKEN, (_, key: string, field?: string) => {
    const value = tokenText(facts.find((f) => f.key === key), field);
    if (value === null) missing = true;
    return value ?? "";
  });
  if (missing) return null;
  const parts: TextPart[] = [];
  let at = 0;
  for (const match of filled.matchAll(LINK)) {
    if (match.index > at) parts.push({ text: filled.slice(at, match.index) });
    parts.push({ text: match[1]!, href: match[2]! });
    at = match.index + match[0].length;
  }
  if (at < filled.length) parts.push({ text: filled.slice(at) });
  return parts;
}

/** The same string as plain text, for structured data and the word and similarity checks. */
export function plainText(text: string, facts: Fact[]): string | null {
  const parts = textParts(text, facts);
  return parts ? parts.map((part) => part.text).join("") : null;
}

/** Everything the guide says now, as one text. */
export function guideText(resolved: ResolvedGuide): string {
  const quotes = resolved.guide.sections.flatMap((section) =>
    section.blocks.flatMap((block) => ("quote" in block ? [resolved.facts.find((f) => f.key === block.quote)?.quote ?? ""] : [])),
  );
  return [...guideStrings(resolved.guide).map((text) => plainText(text, resolved.facts) ?? ""), ...quotes].filter(Boolean).join(" ");
}

/** The pages a guide cites, each once, with the latest day any of its facts was read. */
export function guideSources(facts: Fact[]) {
  const sources = new Map<string, { name: string; url: string; kind: Fact["sourceKind"]; checked: string }>();
  for (const item of facts) {
    const seen = sources.get(item.sourceUrl);
    if (!seen) sources.set(item.sourceUrl, { name: item.sourceName, url: item.sourceUrl, kind: item.sourceKind, checked: item.verifiedAt });
    else if (item.verifiedAt > seen.checked) seen.checked = item.verifiedAt;
  }
  return [...sources.values()];
}
