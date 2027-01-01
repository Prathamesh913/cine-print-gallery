import { beforeEach, describe, expect, it, vi } from "vitest";

const init = vi.fn();
const capture = vi.fn();
const identify = vi.fn();
const reset = vi.fn();

vi.mock("posthog-js", () => ({
  default: { init, capture, identify, reset },
}));

async function loadPosthogModule(key?: string) {
  vi.resetModules();
  if (key) vi.stubEnv("VITE_POSTHOG_KEY", key);
  else vi.unstubAllEnvs();
  return import("../../src/lib/posthog");
}

describe("product analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("window", {});
  });

  it("does nothing without VITE_POSTHOG_KEY", async () => {
    const { initPostHog, captureEvent } = await loadPosthogModule();
    initPostHog();
    captureEvent("pin", { total_pinned: 1 });
    expect(init).not.toHaveBeenCalled();
    expect(capture).not.toHaveBeenCalled();
  });

  it("initializes once and forwards events with properties", async () => {
    const { initPostHog, captureEvent, identifyUser, resetUser } =
      await loadPosthogModule("phc_test_key");
    initPostHog();
    initPostHog();
    captureEvent("pin", { total_pinned: 3, authenticated: false });
    captureEvent("create_collection", { seeded_pins: 3 });
    identifyUser("uid-123");
    resetUser();

    expect(init).toHaveBeenCalledTimes(1);
    expect(init).toHaveBeenCalledWith(
      "phc_test_key",
      expect.objectContaining({
        api_host: "/cp-relay",
        ui_host: "https://us.posthog.com",
        autocapture: false,
        capture_pageview: true,
      }),
    );
    expect(capture).toHaveBeenNthCalledWith(1, "pin", {
      total_pinned: 3,
      authenticated: false,
    });
    expect(capture).toHaveBeenNthCalledWith(2, "create_collection", { seeded_pins: 3 });
    expect(identify).toHaveBeenCalledWith("uid-123");
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
