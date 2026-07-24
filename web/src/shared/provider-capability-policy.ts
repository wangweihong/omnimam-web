import type {
  EngineCapabilityBinding,
  ProviderCapability,
} from "./api/generated/application-platform-client";

type SelectableProviderCapability = Pick<
  ProviderCapability,
  "availability" | "binding_policy" | "kind"
>;

type MutableEngineCapabilityBinding = Pick<EngineCapabilityBinding, "system_managed">;

export function isManuallySelectableProviderCapability(
  capability: SelectableProviderCapability,
) {
  return capability.availability === "available"
    && isManualCatalogProviderCapability(capability);
}

export function isManualCatalogProviderCapability(
  capability: Pick<SelectableProviderCapability, "binding_policy" | "kind">,
) {
  return capability.kind === "catalog" && capability.binding_policy === "manual";
}

export function canMutateEngineCapabilityBinding(
  binding: MutableEngineCapabilityBinding,
) {
  return !binding.system_managed;
}
