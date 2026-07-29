import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { getStatusLabel } from "@/i18n"
import { cn } from "@/lib/utils"
import styles from "./status-badge.module.css"

const statusBadgeVariants = cva(styles.root, {
  variants: {
    tone: {
      muted: styles.muted,
      good: styles.good,
      bad: styles.bad,
    },
  },
  defaultVariants: {
    tone: "muted",
  },
})

const goodStatuses = new Set(["ready", "success", "succeeded", "enabled", "running", "online", "active", "compatible", "fully_supported", "available", "converted"])
const badStatuses = new Set(["failed", "timeout", "lost", "disabled", "canceled", "worker_lost", "lease_expired", "stalled", "incompatible", "unsupported", "stale", "missing"])

type StatusBadgeProps = Omit<React.ComponentPropsWithoutRef<"span">, "children"> & {
  value?: string | boolean
  label?: React.ReactNode
  tone?: NonNullable<VariantProps<typeof statusBadgeVariants>["tone"]>
}

function getStatusTone(value?: string | boolean): NonNullable<VariantProps<typeof statusBadgeVariants>["tone"]> {
  const normalized = String(typeof value === "boolean" ? (value ? "enabled" : "disabled") : value || "unknown").toLowerCase()
  if (goodStatuses.has(normalized)) return "good"
  if (badStatuses.has(normalized)) return "bad"
  return "muted"
}

function StatusBadge({ className, value, label, tone: toneOverride, ...props }: StatusBadgeProps) {
  const raw = typeof value === "boolean" ? (value ? "enabled" : "disabled") : value || "unknown"
  const tone = toneOverride ?? getStatusTone(raw)

  return (
    <span
      data-slot="status-badge"
      data-tone={tone}
      className={cn(statusBadgeVariants({ tone }), className)}
      {...props}
    >
      {label ?? getStatusLabel(raw)}
    </span>
  )
}

export { StatusBadge, getStatusTone, statusBadgeVariants }
export type { StatusBadgeProps }
