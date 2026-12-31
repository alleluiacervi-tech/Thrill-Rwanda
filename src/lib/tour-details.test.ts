import { describe, expect, it } from "vitest";
import { tourDays, tourDetails, tourQuestions } from "@/lib/tour-details";

describe("trip details", () => {
  it("stores blanks as null, so their sections stay off the page", () => {
    const form = new FormData();
    form.set("accommodation", "  A lodge in Kinigi ");
    form.set("transport", "   ");
    expect(tourDetails(form)).toEqual({ accommodation: "A lodge in Kinigi", transport: null, requirements: null, questions: null });
  });

  it("reads one question and answer per line and skips half-written ones", () => {
    expect(tourQuestions("Can children come? Yes, from 6.\nIs lunch included?\nJust a note")).toEqual([
      { question: "Can children come?", answer: "Yes, from 6." },
    ]);
    expect(tourQuestions(null)).toEqual([]);
  });

  it("numbers days once and lifts a short first sentence", () => {
    expect(tourDays("Day 1: Kigali to Akagera. Boat trip.\nday 2 - back to Kigali.")).toEqual([
      { day: "1", title: "Kigali to Akagera", body: "Boat trip." },
      { day: "2", title: null, body: "Back to Kigali." },
    ]);
  });

  it("keeps a range of days as the label and counts on from it", () => {
    expect(tourDays("Day 1: Arrive\nDay 2-3: Akagera\nDays 4 to 5: Nyungwe\nBack to Kigali").map((d) => [d.day, d.body])).toEqual([
      ["1", "Arrive"], ["2–3", "Akagera"], ["4–5", "Nyungwe"], ["6", "Back to Kigali"],
    ]);
  });
});
