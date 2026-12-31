import { afterEach, describe, expect, it, vi } from "vitest";
import { indexNowKey, notifyIndexNow } from "@/lib/indexnow";
import { lastModifiedFrom } from "@/lib/sitemap-lastmod";
import { homeTitle, sectionTitle } from "@/lib/titles";

describe("title formulas", () => {
  it("keeps the homepage line and the section template", () => {
    expect(homeTitle("Thrill Rwanda")).toBe("Thrill Rwanda — Rwanda trips & air tickets");
    expect(sectionTitle("Events and business", "Thrill Rwanda")).toBe("Events and business · Thrill Rwanda");
  });
});

describe("sitemap lastmod", () => {
  it("uses a stored date and drops a missing one", () => {
    const stored = new Date("2026-11-02T08:00:00.000Z");
    expect(lastModifiedFrom(stored)).toEqual(stored);
    expect(lastModifiedFrom(null)).toBeUndefined();
    expect(lastModifiedFrom(new Date("nope"))).toBeUndefined();
  });
});

describe("IndexNow", () => {
  const previous = process.env.INDEXNOW_KEY;

  afterEach(() => {
    if (previous === undefined) delete process.env.INDEXNOW_KEY;
    else process.env.INDEXNOW_KEY = previous;
    vi.restoreAllMocks();
  });

  it("does not call the network off the live domain until a key is set", async () => {
    delete process.env.INDEXNOW_KEY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    expect(indexNowKey()).toBeNull();
    await expect(notifyIndexNow(["/flights"])).resolves.toEqual({ sent: false, reason: "no-key" });
    process.env.INDEXNOW_KEY = "PASTE_CODE_HERE";
    await expect(notifyIndexNow(["/flights"])).resolves.toEqual({ sent: false, reason: "no-key" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses the live site's own key on thrillrwanda.com, and INDEXNOW_KEY over it", async () => {
    delete process.env.INDEXNOW_KEY;
    vi.resetModules();
    vi.doMock("@/lib/site", () => ({ site: { url: "https://thrillrwanda.com" } }));
    const live = await import("@/lib/indexnow");
    expect(live.indexNowKey()).toMatch(/^[0-9a-f]{32}$/);
    process.env.INDEXNOW_KEY = "host-key";
    expect(live.indexNowKey()).toBe("host-key");
    vi.doUnmock("@/lib/site");
    vi.resetModules();
  });

  it("posts the same key to IndexNow and Bing when one is set", async () => {
    process.env.INDEXNOW_KEY = "test-key";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
    await expect(notifyIndexNow(["/flights", "/flights"])).resolves.toEqual({ sent: true });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const urls = fetchSpy.mock.calls.map((call) => String(call[0]));
    expect(urls).toEqual(["https://api.indexnow.org/indexnow", "https://www.bing.com/indexnow"]);
    const body = JSON.parse(String((fetchSpy.mock.calls[0]?.[1] as RequestInit).body));
    expect(body.key).toBe("test-key");
    expect(body.urlList).toHaveLength(1);
  });
});
