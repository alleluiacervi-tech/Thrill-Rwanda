import { afterEach, describe, expect, it, vi } from "vitest";
import { FxportProvider } from "./client";
import { fxportConfig } from "./config";

vi.mock("server-only", () => ({}));

const search = { from: "KGL", to: "NBO", depart: "2027-01-12", adults: 1, children: 0, infants: 0, cabin: "ECONOMY" } as const;
const sandbox = { ok: true, mode: "sandbox", key: "fxp_test_fixture" } as const;
const quoteResponse = (environment: string) => Response.json({ environment, success: true, results: { offers: [] } }, { headers: { "x-environment": environment } });

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("FX-Port API contract", () => {
  it("detects the key environment and refuses a conflicting selector", () => {
    vi.stubEnv("FXPORT_API_KEY", "fxp_live_fixture");
    vi.stubEnv("FXPORT_ENVIRONMENT", "");
    expect(fxportConfig()).toMatchObject({ ok: true, mode: "live" });
    vi.stubEnv("FXPORT_ENVIRONMENT", "sandbox");
    expect(fxportConfig().ok).toBe(false);
    vi.stubEnv("FXPORT_ENVIRONMENT", "production");
    expect(fxportConfig()).toMatchObject({ ok: true, mode: "live" });
  });

  it("uses the supplier search id for re-pricing and rejects an environment mismatch", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(quoteResponse("sandbox")).mockResolvedValueOnce(quoteResponse("live"));
    vi.stubGlobal("fetch", fetch);
    const provider = new FxportProvider(sandbox);
    await expect(provider.verify("fxport.fs_123.fx_offer_123")).resolves.toBeNull();
    const [url, request] = fetch.mock.calls[0];
    expect(url).toBe("https://api.fx-port.com/api/v1/flights/price_flight");
    expect(request.headers.Authorization).toBe("Bearer fxp_test_fixture");
    expect(JSON.parse(request.body)).toEqual({ search_id: "fs_123", offer_id: "fx_offer_123" });
    await expect(provider.verify("fxport.fs_123.fx_offer_123")).rejects.toMatchObject({ status: 502 });
  });

  it("uses the documented multi-city segments and does not leak supplier errors", async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ environment: "sandbox", success: false,
      errors: [{ code: "rate_limit_exceeded", message: "supplier details" }] }, { status: 429 }));
    vi.stubGlobal("fetch", fetch);
    const provider = new FxportProvider(sandbox);
    await expect(provider.search({ ...search, nonstop: true, legs: [{ from: "NBO", to: "EBB", depart: "2027-01-14" }] }))
      .rejects.toMatchObject({ status: 429, code: "rate_limit_exceeded", message: "Flight search is busy. Try again shortly." });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      segments: [
        { origin: "KGL", destination: "NBO", departure_date: "2027-01-12" },
        { origin: "NBO", destination: "EBB", departure_date: "2027-01-14" },
      ],
      cabin_class: "economy", passengers: { adults: 1, children: 0, infants: 0 }, nonstop: true,
    });
  });

  it("sends the documented hold, quote, payment and release requests", async () => {
    const base = { environment: "sandbox", success: true };
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...base, booking: { reference: "supplier-order", pnr: "TEST01" },
        pricing: { agencyCurrency: "DZD", b2bPrice: 12345 }, payment: { paymentRequiredBy: "2027-01-01T10:00:00Z" } }))
      .mockResolvedValueOnce(Response.json({ ...base, orderQuote: { status: "awaiting_payment", pricing: { agencyCurrency: "DZD", b2bPrice: 12345 } } }))
      .mockResolvedValueOnce(Response.json({ ...base, paymentSucceeded: true }))
      .mockResolvedValueOnce(Response.json(base));
    vi.stubGlobal("fetch", fetch);
    const provider = new FxportProvider(sandbox);
    const hold = await provider.reserve({
      offerId: "fxport.fs_123.fx_offer_123", reference: "TRQ-0001", email: "example@example.com", phone: "+250788123456",
      travellers: [{ id: "1", kind: "ADULT", gender: "FEMALE", givenNames: "AMINA", surname: "TESTER", dateOfBirth: "1990-04-02",
        nationality: "RW", documentNumber: "TEST123456", documentExpiry: "2037-01-01" }],
    }, true);
    expect(hold).toMatchObject({ id: "supplier-order", pnr: "TEST01", totalMinor: 1234500 });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      booking_type: "hold", send_email: false, agent_id: "TRQ-0001",
      passengers: [{ type: "adult", identity_documents: [{ type: "passport", issuing_country: "RW" }] }],
    });
    await expect(provider.quoteHold(hold.id)).resolves.toEqual({ currency: "DZD", totalMinor: 1234500 });
    await provider.issueHold(hold.id);
    await provider.cancelHold(hold.id);
    expect(fetch.mock.calls.slice(1).map(([url, request]) => [url.split("/").at(-1), JSON.parse(request.body)])).toEqual([
      ["get_order_quote", { order_id: hold.id }], ["pay_order", { order_id: hold.id }], ["cancel_order", { order_id: hold.id }],
    ]);
  });

  it("fails closed before a live booking write", async () => {
    vi.stubEnv("FLIGHT_BOOKING_ENABLED", "false");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const provider = new FxportProvider({ ok: true, mode: "live", key: "fxp_live_fixture" });
    await expect(provider.reserve({ offerId: "fxport.fs_123.fx_offer_123", reference: "test", email: "", phone: "", travellers: [] }, false))
      .rejects.toMatchObject({ status: 403 });
    expect(fetch).not.toHaveBeenCalled();
  });
});
