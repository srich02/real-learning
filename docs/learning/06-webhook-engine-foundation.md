# Learning Log 06: Webhook engine foundation

## Added

The webhook data model is now migrated locally.

- `WebhookEndpoint` represents a tenant-owned inbound integration endpoint. It stores a SHA-256-compatible secret hash, never the raw signing secret.
- `WebhookEvent` durably stores the incoming payload, external event ID, processing status, attempt count, next retry time, error details, and completion time.

The unique `(endpointId, externalEventId)` constraint is the idempotency boundary: receiving the same provider event again must not create a second event.

Statuses support the durable delivery lifecycle:

```text
PENDING → PROCESSING → SUCCEEDED
                     → RETRYING → DEAD_LETTER
```

Both tables have tenant RLS policies. Next implementation adds signed ingress, HMAC verification, event claiming, exponential backoff, and dead-letter processing locally.
