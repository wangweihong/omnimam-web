import { getStatusLabel } from "@/i18n";

interface Props {
  value?: string | boolean;
}

export function StatusBadge({ value }: Props) {
  const raw = typeof value === "boolean" ? (value ? "enabled" : "disabled") : value || "unknown";
  const text = getStatusLabel(raw);
  const normalized = String(raw).toLowerCase();
  const tone = ["ready", "success", "succeeded", "enabled", "running", "online", "active", "compatible", "fully_supported", "available", "converted"].includes(normalized)
    ? "good"
    : ["failed", "timeout", "lost", "disabled", "canceled", "worker_lost", "lease_expired", "stalled", "incompatible", "unsupported", "stale", "missing"].includes(normalized)
      ? "bad"
      : "muted";
  return <span className={`status ${tone}`}>{text}</span>;
}
