import { describe, expect, it } from "vitest";

import { retryAt, signWebhookPayload, verifyWebhookSignature } from "./webhook-security";

describe("webhook security", () => {
  it("accepts a valid HMAC signature and rejects modified input", () => {
    const payload = '{"event":"customer.updated"}';
    const signature = signWebhookPayload(payload, "local-test-secret");

    expect(verifyWebhookSignature(payload, "local-test-secret", signature)).toBe(true);
    expect(verifyWebhookSignature(`${payload}x`, "local-test-secret", signature)).toBe(false);
  });

  it("uses capped exponential retry delays", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    expect(retryAt(1, now).toISOString()).toBe("2026-01-01T00:01:00.000Z");
    expect(retryAt(3, now).toISOString()).toBe("2026-01-01T00:04:00.000Z");
    expect(retryAt(99, now).toISOString()).toBe("2026-01-01T01:00:00.000Z");
  });
});
