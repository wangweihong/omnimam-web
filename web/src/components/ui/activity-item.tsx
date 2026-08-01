import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const activityMarkerVariants = cva(
  "mt-[var(--activity-marker-margin-top)] size-[var(--activity-marker-size)] rounded-full border-[length:var(--activity-marker-border-width)] border-solid border-[var(--activity-marker-border)] bg-[var(--activity-marker-background)] outline outline-[length:var(--activity-marker-outline-width)] outline-[var(--activity-marker-outline)] [box-shadow:0_0_0_var(--activity-marker-ring-width)_var(--activity-marker-ring)]",
  {
    variants: {
      tone: {
        good: "[--activity-marker-background:var(--activity-marker-good)]",
        warning: "[--activity-marker-background:var(--activity-marker-warning)]",
        blue: "[--activity-marker-background:var(--activity-marker-blue)]",
      },
    },
    defaultVariants: {
      tone: "good",
    },
  },
)

type ActivityItemProps = React.ComponentPropsWithoutRef<"div"> &
  VariantProps<typeof activityMarkerVariants> & {
    meta: React.ReactNode
    title: React.ReactNode
  }

function ActivityItem({ className, meta, title, tone = "good", ...props }: ActivityItemProps) {
  return (
    <div
      data-slot="activity-item"
      data-tone={tone}
      className={cn(
        "grid grid-cols-[var(--activity-item-marker-column)_minmax(0,1fr)] gap-[var(--activity-item-gap)] border-x-0 border-t-0 border-b border-solid border-[var(--activity-item-border)] py-[var(--activity-item-padding-block)] text-[var(--activity-item-foreground)] last:border-b-0",
        className,
      )}
      {...props}
    >
      <span data-slot="activity-marker" aria-hidden="true" className={activityMarkerVariants({ tone })} />
      <span data-slot="activity-copy">
        <strong className="block text-[length:var(--activity-title-font-size)] leading-[var(--activity-title-line-height)] font-[var(--activity-title-font-weight)] tracking-[var(--activity-title-letter-spacing)]">
          {title}
        </strong>
        <span className="mt-[var(--activity-meta-margin-top)] block text-[length:var(--activity-meta-font-size)] leading-[var(--activity-meta-line-height)] font-[var(--activity-meta-font-weight)] tracking-[var(--activity-meta-letter-spacing)] text-[var(--activity-item-muted-foreground)]">
          {meta}
        </span>
      </span>
    </div>
  )
}

export { ActivityItem, activityMarkerVariants }
export type { ActivityItemProps }
