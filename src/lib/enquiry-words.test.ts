import { describe, expect, it } from "vitest";
import { answerLabel, answerText, NEXT_STEP, pathIndex, STAGE_WORDS } from "@/lib/enquiry-words";
import { ENQUIRY_STATUSES } from "@/lib/enquiry-workflow";

describe("enquiry words", () => {
  it("has a word and a next step for every stage", () => {
    for (const status of ENQUIRY_STATUSES) {
      expect(STAGE_WORDS[status]).toBeTruthy();
      expect(NEXT_STEP[status]).toBeTruthy();
    }
  });
  it("counts waiting for details as the conversation, and closed stages as off the path", () => {
    expect(pathIndex("NEEDS_INFORMATION")).toBe(pathIndex("CONTACTED"));
    expect(pathIndex("LOST")).toBe(-1);
  });
  it.each([
    ["demo", true, "Yes"],
    ["journey", "TEMBERA", "Tembera i Wacu"],
    ["tripType", "ROUND_TRIP", "Round trip"],
    ["origin", "KGL", "KGL"],
    ["startDate", "2027-02-03", "Wed, 3 February 2027"],
    ["addOns", ["Guide", "Car"], "Guide, Car"],
    ["leg", { origin: "KGL", adults: 2, note: "" }, "Flying from: KGL · Adults: 2"],
    ["budget", null, ""],
  ])("reads %s %j as words", (key, value, text) => expect(answerText(key, value)).toBe(text));
  it("turns a stored key into a label", () => expect(answerLabel("preferredHotelArea")).toBe("Preferred hotel area"));
});
