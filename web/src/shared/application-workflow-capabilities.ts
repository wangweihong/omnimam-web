import type { ApplicationEngineType } from "./api/generated/application-platform-client";

export function getEngineCapabilityOptions(
  engineType: ApplicationEngineType | null,
  locale: "zh-CN" | "en-US",
) {
  if (!engineType) return [];
  const ids = Object.keys(engineType.operation_executors).sort();
  const names = engineType.capability_definitions[locale] || engineType.capability_definitions["en-US"];
  return ids.map((id, index) => ({ id, name: names[index] || id }));
}
