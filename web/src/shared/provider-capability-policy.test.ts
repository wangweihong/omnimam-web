import { describe, expect, it } from "vitest";

import {
  canMutateEngineCapabilityBinding,
  isManualCatalogProviderCapability,
  isManuallySelectableProviderCapability,
} from "./provider-capability-policy";

describe("provider capability policy", () => {
  it("allows only available manual catalog capabilities in user selection flows", () => {
    expect(isManuallySelectableProviderCapability({
      availability: "available",
      binding_policy: "manual",
      kind: "catalog",
    })).toBe(true);
    expect(isManuallySelectableProviderCapability({
      availability: "available",
      binding_policy: "required_immutable",
      kind: "engine_binding",
    })).toBe(false);
    expect(isManuallySelectableProviderCapability({
      availability: "unavailable",
      binding_policy: "manual",
      kind: "catalog",
    })).toBe(false);
    expect(isManualCatalogProviderCapability({
      binding_policy: "manual",
      kind: "catalog",
    })).toBe(true);
    expect(isManualCatalogProviderCapability({
      binding_policy: "required_immutable",
      kind: "engine_binding",
    })).toBe(false);
  });

  it("prevents system-managed bindings from entering mutation flows", () => {
    expect(canMutateEngineCapabilityBinding({ system_managed: false })).toBe(true);
    expect(canMutateEngineCapabilityBinding({ system_managed: true })).toBe(false);
  });
});
