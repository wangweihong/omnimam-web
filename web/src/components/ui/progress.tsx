import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const progressVariants = cva(
  "group/progress flex w-full min-w-[var(--progress-min-width)] items-center gap-[var(--progress-gap)] font-sans text-[var(--progress-foreground)] opacity-100 outline-none hover:opacity-100 active:opacity-100 focus-visible:[outline:var(--progress-focus-outline)] focus-visible:outline-offset-0",
  {
    variants: {
      active: {
        true: "opacity-100",
        false: "",
      },
      disabled: {
        true: "pointer-events-none cursor-not-allowed opacity-[var(--progress-disabled-opacity)]",
        false: "",
      },
    },
    defaultVariants: {
      active: false,
      disabled: false,
    },
  },
)

type ProgressProps = Omit<React.ComponentPropsWithoutRef<"div">, "children"> &
  VariantProps<typeof progressVariants> & {
    label?: React.ReactNode
    max?: number
    value: number
  }

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  {
    active = false,
    "aria-valuetext": ariaValueText,
    className,
    disabled = false,
    label,
    max = 100,
    style,
    value,
    ...props
  },
  ref,
) {
  const normalizedMax = Number.isFinite(max) && max > 0 ? max : 100
  const normalizedValue = Number.isFinite(value)
    ? Math.min(Math.max(value, 0), normalizedMax)
    : 0
  const percentage = (normalizedValue / normalizedMax) * 100
  const renderedLabel = label ?? `${Math.round(percentage)}%`
  const isActive = Boolean(active && !disabled)
  const progressStyle = {
    ...style,
    "--progress-value": `${percentage}%`,
  } as React.CSSProperties

  return (
    <div
      {...props}
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={normalizedMax}
      aria-valuenow={normalizedValue}
      aria-valuetext={
        ariaValueText ?? (typeof renderedLabel === "string" ? renderedLabel : undefined)
      }
      aria-disabled={disabled || undefined}
      data-slot="progress"
      data-active={isActive ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      className={cn(progressVariants({ active: isActive, disabled }), className)}
      style={progressStyle}
    >
      <span
        data-slot="progress-track"
        aria-hidden="true"
        className="h-[var(--progress-track-height)] w-[var(--progress-track-width)] shrink-0 overflow-hidden rounded-[var(--progress-radius)] bg-[var(--progress-track-background)]"
      >
        <span
          data-slot="progress-indicator"
          className="block h-full w-[var(--progress-value)] rounded-[inherit] bg-[var(--progress-indicator-background)]"
        />
      </span>
      <span
        data-slot="progress-label"
        aria-hidden="true"
        className="w-[var(--progress-label-width)] shrink-0 text-right text-[length:var(--progress-label-font-size)] leading-[var(--progress-label-line-height)] font-[var(--progress-label-font-weight)] tracking-[var(--progress-label-letter-spacing)] text-[var(--progress-label-foreground)]"
      >
        {renderedLabel}
      </span>
    </div>
  )
})

export { Progress, progressVariants }
export type { ProgressProps }
