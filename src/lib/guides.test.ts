import { describe, expect, it } from "vitest";
import { FACTS, validFact } from "./facts";
import { GUIDE_GROUPS, GUIDES, guideBySlug, guideStrings, guideText, plainText, resolveGuide, textParts, tokenKeys } from "./guides";
import { countWords, similarity } from "./route-insights";

/** The day the guides were written: every fact is in date. */
const NOW = new Date("2026-12-10T10:00:00Z");
const resolved = GUIDES.map((guide) => resolveGuide(guide, NOW));

/** Guide prose with the tokens and link targets taken out: what a writer typed. */
const typed = (text: string) => text.replace(/\{[^}]+\}/g, "").replace(/\]\([^)]+\)/g, "]");

describe("guides", () => {
  it("take every number from the facts registry, never from the prose", () => {
    const digits = GUIDES.flatMap((guide) =>
      [guide.title, guide.description, guide.kicker, ...guideStrings(guide)]
        .filter((text) => /\d/.test(typed(text)))
        .map((text) => `${guide.slug}: ${text}`),
    );
    expect(digits).toEqual([]);
  });

  it("name only facts that exist, with an https source and dates", () => {
    for (const guide of GUIDES) {
      for (const key of guide.factKeys) {
        const found = FACTS.find((f) => f.key === key);
        expect(found && validFact(found), `${guide.slug}: ${key}`).toBe(true);
      }
      // A `:until` or `:note` token needs the field it prints.
      for (const text of guideStrings(guide)) expect(textParts(text, FACTS), `${guide.slug}: ${text}`).not.toBeNull();
    }
  });

  it("are indexable today, with an official source, an answer and two places to book", () => {
    for (const item of resolved) {
      const { guide } = item;
      expect(item.withheld, guide.slug).toEqual([]);
      expect(item.index, guide.slug).toBe(true);
      expect(item.facts.some((f) => f.sourceKind === "official"), guide.slug).toBe(true);
      expect(guide.bookable.length, guide.slug).toBeGreaterThanOrEqual(2);
      expect(countWords(plainText(guide.answer, item.facts) ?? ""), guide.slug).toBeGreaterThanOrEqual(30);
      expect(countWords(guideText(item)), guide.slug).toBeGreaterThanOrEqual(300);
      expect(GUIDE_GROUPS, guide.slug).toContain(guide.group);
    }
  });

  it("have their own title, description and address", () => {
    for (const field of ["slug", "title", "description"] as const) {
      expect(new Set(GUIDES.map((guide) => guide[field])).size, field).toBe(GUIDES.length);
    }
    for (const guide of GUIDES) {
      expect(guide.slug, guide.slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(guide.description.length, guide.slug).toBeLessThanOrEqual(200);
    }
  });

  it("are distinct pages: under 60% similar to every other guide (brief §6.4)", () => {
    const texts = resolved.map((item) => ({ slug: item.guide.slug, text: guideText(item) }));
    for (const a of texts) {
      for (const b of texts) {
        if (a.slug < b.slug) expect(similarity(a.text, b.text), `${a.slug} vs ${b.slug}`).toBeLessThan(0.6);
      }
    }
  });

  it("target the question, never the tourism board's brand", () => {
    for (const guide of GUIDES) {
      const headings = [guide.title, guide.description, guide.kicker, ...guide.sections.map((section) => section.heading)];
      // "Best time to visit Rwanda" is the traveller's question; "Visit Rwanda" is the board's brand.
      for (const text of headings) expect(text, `${guide.slug}: ${text}`).not.toContain("Visit Rwanda");
    }
  });

  it("link only to clean pages on this site and to other guides that exist", () => {
    const allowed = /^\/(guides(\/[a-z-]+)?|updates|tours|experiences(\/[a-z-]+)?|national-parks(\/[a-z-]+)?|destinations(\/[a-z-]+)?|tembera-iwacu|flights|transfers|enquire)$/;
    for (const guide of GUIDES) {
      const internal = [
        ...guide.bookable.map((link) => link.href),
        ...guideStrings(guide).flatMap((text) => [...text.matchAll(/\]\((\/[^)]*)\)/g)].map((match) => match[1]!)),
      ];
      for (const href of internal) {
        expect(href, `${guide.slug}: ${href}`).toMatch(allowed);
        if (href.startsWith("/guides/")) expect(guideBySlug(href.slice("/guides/".length)), `${guide.slug}: ${href}`).toBeDefined();
      }
      for (const slug of guide.related ?? []) expect(guideBySlug(slug), `${guide.slug}: ${slug}`).toBeDefined();
    }
  });

  it("drop the sentence, and the index tag if the answer needs it, when a critical fact is past its review date", () => {
    const afterYearEnd = new Date("2027-01-02T10:00:00Z");
    const priceGuide = guideBySlug("rwanda-gorilla-permit-price")!;
    const later = resolveGuide(priceGuide, afterYearEnd);
    expect(later.index).toBe(false);
    expect(later.missing).toContain("gorilla-permit-promo-rwandan-eac");
    expect(plainText(priceGuide.answer, later.facts)).toBeNull();
    // The standard rate is read again by the end of January, so it is still stated.
    expect(plainText("{gorilla-permit-standard}", later.facts)).toBe("US$1,500");
    expect(tokenKeys("{a-b} and {c:date}")).toEqual(["a-b", "c"]);

    // A guide whose answer does not state the expired rates keeps its place, without them.
    const seasons = resolveGuide(guideBySlug("best-time-to-visit-rwanda")!, afterYearEnd);
    expect(seasons.withheld).toContain("gorilla-permit-promo-rwandan-eac");
    expect(seasons.missing).toEqual([]);
    expect(seasons.index).toBe(true);
    expect(guideText(seasons)).not.toContain("US$200");
    expect(guideText(seasons)).toContain("June to mid-September");

    // Government advice past its review date is taken down, and the safety guide with it.
    const safety = resolveGuide(guideBySlug("is-rwanda-safe-to-visit")!, afterYearEnd);
    expect(safety.index).toBe(false);
    expect(guideText(safety)).not.toContain("Rubavu");
  });

  it("quote governments on safety and say nothing of our own", () => {
    const safety = resolveGuide(guideBySlug("is-rwanda-safe-to-visit")!, NOW);
    const quotes = safety.guide.sections.flatMap((section) => section.blocks.flatMap((block) => ("quote" in block ? [block.quote] : [])));
    expect(quotes.length).toBeGreaterThanOrEqual(7);
    for (const key of quotes) expect(FACTS.find((f) => f.key === key)?.critical, key).toBe(true);
    const ours = guideStrings(safety.guide).join(" ").toLowerCase();
    for (const claim of ["is safe", "totally safe", "perfectly safe", "very safe", "safest", "not safe", "unsafe", "dangerous"]) {
      expect(ours, claim).not.toContain(claim);
    }
  });
});
