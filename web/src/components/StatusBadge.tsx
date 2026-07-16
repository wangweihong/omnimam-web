interface Props {
  value?: string | boolean;
}

export function StatusBadge({ value }: Props) {
  const text = typeof value === "boolean" ? (value ? "enabled" : "disabled") : value || "unknown";
  const normalized = text.toLowerCase();
  const tone = ["ready", "success", "succeeded", "enabled", "running", "online", "active", "compatible", "fully_supported", "available"].includes(normalized)
    ? "good"
    : ["failed", "timeout", "lost", "disabled", "canceled", "worker_lost", "lease_expired", "stalled", "incompatible", "unsupported"].includes(normalized)
      ? "bad"
      : "muted";
  return <span className={`status ${tone}`}>{text}</span>;
}
