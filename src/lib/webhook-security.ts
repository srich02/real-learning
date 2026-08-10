import { createHmac, timingSafeEqual } from "node:crypto";

export function signWebhookPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(payload: string, secret: string, signature: string | null): boolean {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(signWebhookPayload(payload, secret), "hex");
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function retryAt(attempts: number, now = new Date()): Date {
  const cappedAttempts = Math.min(Math.max(attempts, 1), 8);
  const delayMs = Math.min(60_000 * 2 ** (cappedAttempts - 1), 3_600_000);
  return new Date(now.getTime() + delayMs);
}
