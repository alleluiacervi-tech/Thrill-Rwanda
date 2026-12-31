import { describe, expect, it } from "vitest";
import { parseBlog, parseInline, readingMinutes, safeHref, safeImage } from "@/lib/blog-text";
import { BLOG_STARTERS } from "@/lib/blog-starters";

describe("blog text", () => {
  it("reads headings, lists, quotes, photos and paragraphs", () => {
    const blocks = parseBlog("## Lake Kivu\n\nA quiet\nshore.\n\n- Swim\n- Sail\n\n1. First\n\n> Slow down\n\n![The lake](/media/a.jpg)");
    expect(blocks.map((b) => b.type)).toEqual(["h2", "p", "ul", "ol", "quote", "img"]);
    expect(blocks[1]).toEqual({ type: "p", text: [{ text: "A quiet shore." }] });
  });
  it("keeps bold and links, and leaves unsafe links as the text typed", () => {
    expect(parseInline("a **b** [c](/tours)")).toEqual([{ text: "a " }, { text: "b", bold: true }, { text: " " }, { text: "c", href: "/tours" }]);
    expect(parseInline("[x](javascript:alert)")).toEqual([{ text: "[x](javascript:alert)" }]);
  });
  it.each(["javascript:alert(1)", "//evil.example", "/\\evil.example", "http://plain.example", "data:text/html,x", 'https://a.example/"onx='])("refuses %s", (href) =>
    expect(safeHref(href)).toBeNull());
  it("takes photos from this site or https only", () => {
    expect(safeImage("/media/a.jpg")).toBe("/media/a.jpg");
    expect(safeImage("mailto:a@b.rw")).toBeNull();
    expect(safeImage("#top")).toBeNull();
  });
  it("shows pasted HTML as text", () => expect(parseBlog("<script>x</script>")).toEqual([{ type: "p", text: [{ text: "<script>x</script>" }] }]));
  it("never says zero minutes", () => expect(readingMinutes("")).toBe(1));
  it("has starter posts that all parse", () => {
    for (const post of BLOG_STARTERS) expect(parseBlog(post.body).length).toBeGreaterThan(3);
  });
});
