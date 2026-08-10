import { describe, expect, it } from "vitest";

import { TenantAccessDeniedError, getActiveTenant } from "./active-tenant";

describe("getActiveTenant", () => {
  it("rejects an empty user ID before querying the database", async () => {
    await expect(getActiveTenant("", "tenant_acme")).rejects.toBeInstanceOf(
      TenantAccessDeniedError,
    );
  });

  it("rejects an empty tenant ID before querying the database", async () => {
    await expect(getActiveTenant("user_anna", "")).rejects.toBeInstanceOf(
      TenantAccessDeniedError,
    );
  });
});
