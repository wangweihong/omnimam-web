import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const statusPillVariants = cva(
  "inline-flex items-center gap-[var(--status-pill-gap)] rounded-[var(--status-pill-radius)] bg-[var(--status-pill-background)] px-[var(--status-pill-padding-inline)] py-[var(--status-pill-padding-block)] font-sans text-[length:var(--status-pill-font-size)] leading-[var(--status-pill-line-height)] font-[var(--status-pill-font-weight)] tracking-[var(--status-pill-letter-spacing)] text-[var(--status-pill-foreground)] outline-none hover:bg-[var(--status-pill-background)] active:bg-[var(--status-pill-background)] focus-visible:[outline:var(--status-pill-focus-outline)] focus-visible:outline-offset-0",
  {
    variants: {
      tone: {
        muted: "",
        good: "",
        bad: "",
      },
      disabled: {
        true: "pointer-events-none cursor-not-allowed opacity-[var(--status-pill-disabled-opacity)]",
        false: "",
      },
    },
    defaultVariants: {
      tone: "good",
      disabled: false,
    },
  },
)

const statusPillDotVariants = cva(
  "size-[var(--status-pill-dot-size)] shrink-0 rounded-[50%]",
  {
    variants: {
      tone: {
        muted: "bg-[var(--status-pill-dot-muted)]",
        good: "bg-[var(--status-pill-dot-good)]",
        bad: "bg-[var(--status-pill-dot-bad)]",
      },
    },
    defaultVariants: {
      tone: "good",
    },
  },
)

type StatusPillProps = React.ComponentPropsWithoutRef<"span"> &
  VariantProps<typeof statusPillVariants> & {
    "data-slot"?: string
  }

const StatusPill = React.forwardRef<HTMLSpanElement, StatusPillProps>(function StatusPill(
  {
    children,
    className,
    "data-slot": dataSlot = "status-pill",
    disabled = false,
    tone = "good",
    ...props
  },
  ref,
) {
  return (
    <span
      {...props}
      ref={ref}
      data-slot={dataSlot}
      data-tone={tone}
      data-disabled={disabled ? "true" : undefined}
      aria-disabled={disabled || undefined}
      className={cn(statusPillVariants({ disabled, tone }), className)}
    >
      <span
        data-slot="status-pill-dot"
        aria-hidden="true"
        className={statusPillDotVariants({ tone })}
      />
      {children}
    </span>
  )
})

export { StatusPill, statusPillDotVariants, statusPillVariants }
export type { StatusPillProps }
