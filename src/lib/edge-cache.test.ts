import { describe, expect, it } from "vitest";
import { edgeCacheable } from "@/lib/edge-cache";

const base = { method: "GET", signedIn: false, privatePreview: false };

describe("edgeCacheable", () => {
  it("marks public pages for signed-out visitors", () => {
    for (const pathname of ["/", "/tours", "/tours/gorilla-trek-escape-3-day-comfort", "/flights", "/flights/kigali-to-nairobi", "/guides/rwanda-visa-on-arrival", "/enquire"]) {
      expect(edgeCacheable({ ...base, pathname })).toBe(true);
    }
  });

  it("never marks private, transactional or API responses", () => {
    for (const pathname of ["/api/visitor-currency", "/admin", "/account/bookings", "/staff/finance", "/provider", "/checkout/TR-1", "/pay/abc", "/payments/status/TR-1", "/flights/book", "/flights/book/off_1", "/sign-in", "/robots.txt"]) {
      expect(edgeCacheable({ ...base, pathname })).toBe(false);
    }
  });

  it("never marks a signed-in visitor, a private preview or a form post", () => {
    expect(edgeCacheable({ ...base, pathname: "/", signedIn: true })).toBe(false);
    expect(edgeCacheable({ ...base, pathname: "/", privatePreview: true })).toBe(false);
    expect(edgeCacheable({ ...base, pathname: "/enquire", method: "POST" })).toBe(false);
    expect(edgeCacheable({ ...base, pathname: "/tours", rsc: true })).toBe(false);
  });
});
