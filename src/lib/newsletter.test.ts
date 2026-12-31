import { describe, expect, it } from "vitest";
import { letterParagraphs, renderLetter } from "@/lib/newsletter";
import { buildSite } from "@/lib/site-config";

const brand = buildSite(null);
const letter = { subject: "News <b>", message: "Hello.\r\n\r\nSecond <script>.\n\n\n", buttonLabel: "See trips", buttonHref: "/experiences" };

describe("newsletter letter", () => {
  it("splits paragraphs on blank lines", () => expect(letterParagraphs(letter.message)).toEqual(["Hello.", "Second <script>."]));
  it("carries an unsubscribe link and the one-click header, and escapes what was typed", () => {
    const mail = renderLetter(letter, brand, "t".repeat(32));
    expect(mail.html).toContain(`/newsletter/${"t".repeat(32)}?leave=1`);
    expect(mail.text).toContain("leave=1");
    expect(mail.html).not.toContain("<script>.");
    expect(mail.headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });
  it("sends a preview without anyone's private link", () => expect(renderLetter(letter, brand, null).headers).toBeUndefined());
});
