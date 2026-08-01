import * as React from "react"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

import { Button, type ButtonProps } from "./button"

const utilityToggleVariants = cva(
  "h-[var(--utility-toggle-height)] min-w-[var(--utility-toggle-min-width)] gap-[var(--utility-toggle-gap)] rounded-[var(--utility-toggle-radius)] border border-[var(--utility-toggle-border)] bg-[var(--utility-toggle-background)] px-[var(--utility-toggle-padding-inline)] py-0 text-[length:var(--utility-toggle-font-size)] font-[var(--utility-toggle-font-weight)] text-[var(--utility-toggle-foreground)] shadow-none transition-all duration-[var(--utility-toggle-transition-duration)] ease-[var(--utility-toggle-transition-easing)] hover:-translate-y-[var(--utility-toggle-hover-lift)] hover:bg-[var(--utility-toggle-hover-background)] hover:text-[var(--utility-toggle-foreground)] hover:shadow-[var(--shadow-utility-toggle-hover)] active:translate-y-0 active:bg-[var(--utility-toggle-hover-background)] aria-expanded:bg-[var(--utility-toggle-hover-background)] aria-expanded:text-[var(--utility-toggle-foreground)] disabled:translate-y-0 disabled:bg-[var(--utility-toggle-background)] disabled:text-[var(--utility-toggle-foreground)] max-[760.02px]:w-[var(--utility-toggle-compact-width)] max-[760.02px]:min-w-[var(--utility-toggle-compact-width)] max-[760.02px]:px-0",
)

type UtilityToggleProps = Omit<
  ButtonProps,
  "aria-label" | "asChild" | "children" | "size" | "surface" | "variant"
> & {
  accessibleLabel: string
  icon: React.ReactNode
  label: React.ReactNode
}

const UtilityToggle = React.forwardRef<HTMLButtonElement, UtilityToggleProps>(
  function UtilityToggle(
    { accessibleLabel, className, icon, label, type = "button", ...props },
    ref,
  ) {
    return (
      <Button
        ref={ref}
        data-slot="utility-toggle"
        variant="ghost"
        type={type}
        aria-label={accessibleLabel}
        className={cn(utilityToggleVariants({ className }))}
        {...props}
      >
        <span
          data-slot="utility-toggle-icon"
          aria-hidden="true"
          className="grid size-[var(--utility-toggle-icon-size)] shrink-0 place-items-center rounded-[var(--utility-toggle-icon-radius)] bg-[var(--utility-toggle-icon-background)] text-[length:var(--utility-toggle-icon-font-size)] [&_svg]:size-[var(--utility-toggle-icon-font-size)]"
        >
          {icon}
        </span>
        <span
          data-slot="utility-toggle-label"
          className="whitespace-nowrap max-[760.02px]:hidden"
        >
          {label}
        </span>
      </Button>
    )
  },
)

export { UtilityToggle, utilityToggleVariants }
export type { UtilityToggleProps }
