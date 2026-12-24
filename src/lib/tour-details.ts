/**
 * The optional parts of a trip page: where you sleep, how you travel, what to
 * have ready, and its own questions. Nothing is written for the owner: a blank
 * field leaves its section off the page.
 */
const DETAIL_FIELDS = ["accommodation", "transport", "requirements", "questions"] as const;
export type TourDetails = Record<(typeof DETAIL_FIELDS)[number], string | null>;

/** The four texts as the listing form sent them, ready to store. */
export function tourDetails(form: FormData): TourDetails {
  return Object.fromEntries(
    DETAIL_FIELDS.map((name) => [name, String(form.get(name) ?? "").trim().slice(0, 3000) || null]),
  ) as TourDetails;
}

/** "Can we stop for lunch? Yes, in Huye." per line. A line without a question mark, or without an answer, is left out. */
export function tourQuestions(text: string | null): { question: string; answer: string }[] {
  return (text ?? "").split(/\n+/).flatMap((line) => {
    const at = line.indexOf("?");
    const question = line.slice(0, at + 1).trim();
    const answer = line.slice(at + 1).trim();
    return at > 0 && answer ? [{ question, answer }] : [];
  });
}

/**
 * The itinerary, one day per line. "Day 3:" in front is dropped, since the page
 * numbers the days, and a short first sentence becomes the day's heading.
 */
export function tourDays(itinerary: string): { day: number; title: string | null; body: string }[] {
  return itinerary
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, i) => {
      const text = line.replace(/^day\s*\d+\s*[:.\-–]\s*/i, "");
      const clean = text.charAt(0).toUpperCase() + text.slice(1);
      const [, first, rest] = /^([^.]{3,80})\.\s+(\S[\s\S]*)$/.exec(clean) ?? [];
      return first && rest ? { day: i + 1, title: first, body: rest } : { day: i + 1, title: null, body: clean };
    });
}
