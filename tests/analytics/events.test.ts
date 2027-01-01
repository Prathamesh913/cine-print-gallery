import { beforeEach, describe, expect, it, vi } from "vitest";

const record = vi.fn(() => Promise.resolve({ ok: true }));

vi.mock("../../src/lib/analytics-ingest", () => ({
  recordProductEvent: (input: unknown) => record(input),
}));

const store = new Map<string, string>();

vi.stubGlobal("window", {});
vi.stubGlobal("localStorage", {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
});

describe("product analytics events", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.clear();
  });

  it("emits first_visit once and return_visit with day gap later", async () => {
    const { trackVisit } = await import("../../src/lib/events");
    trackVisit();
    expect(record).toHaveBeenCalledWith({
      data: expect.objectContaining({ name: "first_visit", distinctId: expect.any(String) }),
    });

    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    store.set("cineprint:last_visit", yesterday);
    trackVisit();
    expect(record).toHaveBeenLastCalledWith({
      data: expect.objectContaining({
        name: "return_visit",
        properties: { days_since_last_visit: 1 },
        distinctId: expect.any(String),
      }),
    });
  });

  it("forwards event properties with a stable browser id", async () => {
    const { trackEvent } = await import("../../src/lib/events");
    trackEvent("pin", { total_pinned: 3, authenticated: false });
    const firstId = record.mock.calls[0][0].data.distinctId;
    trackEvent("create_collection", { seeded_pins: 3 });
    expect(record.mock.calls[1][0].data.distinctId).toBe(firstId);
    expect(record.mock.calls[0][0].data).toEqual({
      name: "pin",
      properties: { total_pinned: 3, authenticated: false },
      distinctId: firstId,
    });
  });
});
