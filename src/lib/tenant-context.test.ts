import { describe, expect, it } from "vitest";
import { isTenantRole, requireRole } from "./tenant-context";

describe("isTenantRole", () => {
  it("returns true when context role is allowed", () => {
    const context = {
      tenantId: "tenant_acme",
      userId: "user_anna",
      role: "ADMIN",
    } as const;

    expect(isTenantRole(context, ["OWNER", "ADMIN"])).toBe(true);
  });

  it("returns false when context role is not allowed", () => {
    const context = {
      tenantId: "tenant_acme",
      userId: "user_vincent",
      role: "VIEWER",
    } as const;

    expect(isTenantRole(context, ["OWNER", "ADMIN"])).toBe(false);
  });
});

describe("requireRole", () => {
  it("does not throw when context role is allowed", () => {
    const context = {
      tenantId: "tenant_acme",
      userId: "user_anna",
      role: "ADMIN",
    } as const;

    expect(() => requireRole(context, ["OWNER", "ADMIN"])).not.toThrow();
  });

  it("throws when context role is not allowed", () => {
    const context = {
      tenantId: "tenant_acme",
      userId: "user_vincent",
      role: "VIEWER",
    } as const;

    expect(() => requireRole(context, ["OWNER", "ADMIN"])).toThrow(
      "Forbidden: role VIEWER requires one of OWNER, ADMIN",
    );
  });
});