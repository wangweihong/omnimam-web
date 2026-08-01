import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex min-w-[var(--badge-min-width)] items-center justify-center rounded-[var(--badge-radius)] border-0 bg-[var(--badge-background)] px-[var(--badge-padding-inline)] py-[var(--badge-padding-block)] font-sans text-center text-[length:var(--badge-font-size)] leading-[var(--badge-line-height)] font-[var(--badge-font-weight)] tracking-[var(--badge-letter-spacing)] text-[var(--badge-foreground)] outline-none [transition:var(--badge-transition)] hover:opacity-100 focus-visible:[outline:var(--badge-focus-outline)] focus-visible:outline-offset-0",
  {
    variants: {
      active: {
        true: "bg-[var(--badge-active-background)] text-[var(--badge-active-foreground)]",
        false: "",
      },
      disabled: {
        true: "pointer-events-none cursor-not-allowed opacity-[var(--badge-disabled-opacity)]",
        false: "",
      },
    },
    defaultVariants: {
      active: false,
      disabled: false,
    },
  },
)

type BadgeProps = React.ComponentPropsWithoutRef<"span"> &
  VariantProps<typeof badgeVariants>

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { active = false, className, disabled = false, ...props },
  ref,
) {
  return (
    <span
      {...props}
      ref={ref}
      data-slot="badge"
      data-active={active ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      aria-disabled={disabled || undefined}
      className={cn(badgeVariants({ active, disabled }), className)}
    />
  )
})

export { Badge, badgeVariants }
export type { BadgeProps }
