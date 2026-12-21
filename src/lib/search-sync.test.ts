import { generateKeyPairSync, createVerify } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ after: () => undefined }));
vi.mock("@/lib/db", () => ({ db: {} }));

import { diffSearchUrls, pageFingerprint, type TrackedUrl } from "@/lib/search-sync";
import { searchConsoleCredentials, serviceAccountAssertion } from "@/lib/google-search-console";

const now = new Date("2026-12-21T10:00:00Z");
const tour = (price: number) => ({ url: "https://x.rw/tours/gorilla", content: { name: "Gorilla", priceMinor: price } });
const row = (url: string, fingerprint: string, removedAt: Date | null = null): TrackedUrl => ({ url, fingerprint, changedAt: null, removedAt });

describe("pageFingerprint", () => {
  it("ignores crawl hints and key order", () => {
    const a = pageFingerprint({ url: "u", content: { a: 1, b: [1, 2] }, priority: 0.8 });
    const b = pageFingerprint({ url: "u", content: { b: [1, 2], a: 1 }, changeFrequency: "daily" });
    expect(a).toBe(b);
  });
  it("changes when what the page shows changes", () => {
    expect(pageFingerprint(tour(100))).not.toBe(pageFingerprint(tour(120)));
  });
});

describe("diffSearchUrls", () => {
  it("seeds an empty table without announcing anything, keeping each page's own date", () => {
    const diff = diffSearchUrls([{ url: "a", lastModified: "2026-12-01" }, { url: "b" }], [], now);
    expect(diff.added).toEqual([]);
    expect(diff.upserts.map((u) => u.changedAt?.toISOString() ?? null)).toEqual(["2026-12-01T00:00:00.000Z", null]);
  });

  it("finds new, changed, removed and returning pages", () => {
    const old = pageFingerprint(tour(100));
    const tracked = [row(tour(100).url, old), row("https://x.rw/tours/gone", "f"), row("https://x.rw/tours/back", "f", now)];
    const diff = diffSearchUrls([tour(120), { url: "https://x.rw/tours/new" }, { url: "https://x.rw/tours/back" }], tracked, now);
    expect(diff.changed).toEqual(["https://x.rw/tours/gorilla"]);
    expect(diff.added).toEqual(["https://x.rw/tours/new", "https://x.rw/tours/back"]);
    expect(diff.removed).toEqual(["https://x.rw/tours/gone"]);
    expect(diff.upserts.every((u) => u.changedAt === now)).toBe(true);
  });

  it("leaves an unchanged page alone", () => {
    const diff = diffSearchUrls([tour(100)], [row(tour(100).url, pageFingerprint(tour(100)))], now);
    expect(diff.upserts).toEqual([]);
    expect(diff.removed).toEqual([]);
  });

  it("does not report a page already removed again", () => {
    const diff = diffSearchUrls([{ url: "a" }], [row("a", pageFingerprint({ url: "a" })), row("b", "f", now)], now);
    expect(diff.removed).toEqual([]);
  });
});

describe("Search Console credentials", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

  it("stays off until both values are set", () => {
    expect(searchConsoleCredentials({})).toBeNull();
    expect(searchConsoleCredentials({ GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL: "a@b" })).toBeNull();
  });

  it("accepts a key pasted with \\n escapes and defaults to the domain property", () => {
    const creds = searchConsoleCredentials({
      GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL: "sync@project.iam.gserviceaccount.com",
      GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY: pem.replace(/\n/g, "\\n"),
    });
    expect(creds?.privateKey).toContain("\n");
    expect(creds?.property).toMatch(/^sc-domain:/);
  });

  it("signs a verifiable RS256 assertion for the webmasters scope", () => {
    const jwt = serviceAccountAssertion({ clientEmail: "sync@p.iam.gserviceaccount.com", privateKey: pem }, now.getTime());
    const [header, claims, signature] = jwt.split(".");
    const ok = createVerify("RSA-SHA256").update(`${header}.${claims}`).verify(publicKey, Buffer.from(signature, "base64url"));
    expect(ok).toBe(true);
    const body = JSON.parse(Buffer.from(claims, "base64url").toString());
    expect(body.scope).toBe("https://www.googleapis.com/auth/webmasters");
    expect(body.exp - body.iat).toBe(3600);
  });
});
