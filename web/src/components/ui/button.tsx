import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex max-w-full shrink-0 cursor-pointer items-center justify-center gap-2 border-0 bg-clip-padding font-sans text-[length:var(--button-font-size)] leading-[var(--button-line-height)] tracking-normal whitespace-nowrap shadow-none outline-none select-none transition-all duration-[var(--button-transition-duration)] ease-[var(--button-transition-easing)] focus-visible:ring-[length:var(--button-focus-ring-width)] focus-visible:ring-[var(--button-focus-ring)] active:not-aria-[haspopup]:translate-y-0 disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-[var(--button-disabled-opacity)] disabled:shadow-none aria-invalid:border aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "h-[var(--button-primary-height)] rounded-[var(--button-primary-radius)] bg-[var(--button-primary-background)] px-[var(--button-primary-padding-inline)] py-0 font-bold text-[var(--button-primary-foreground)] hover:-translate-y-[var(--button-hover-lift)] hover:bg-[var(--button-primary-hover-background)] hover:text-[var(--button-primary-foreground)] hover:shadow-[var(--shadow-button-primary-hover)] aria-expanded:bg-[var(--button-primary-hover-background)] aria-expanded:text-[var(--button-primary-foreground)]",
        outline:
          "h-[var(--button-ghost-height)] rounded-[var(--button-ghost-radius)] border border-[var(--line)] bg-[var(--button-ghost-background)] px-[var(--button-ghost-padding-inline)] py-0 font-semibold text-[var(--button-ghost-foreground)] hover:-translate-y-[var(--button-hover-lift)] hover:bg-[var(--button-ghost-hover-background)] hover:text-[var(--button-ghost-foreground)] aria-expanded:bg-[var(--button-ghost-hover-background)] aria-expanded:text-[var(--button-ghost-foreground)]",
        secondary:
          "h-[var(--button-ghost-height)] rounded-[var(--button-ghost-radius)] bg-secondary px-[var(--button-ghost-padding-inline)] py-0 font-semibold text-secondary-foreground hover:-translate-y-[var(--button-hover-lift)] hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "text-[var(--button-ghost-foreground)] hover:bg-muted hover:text-[var(--button-ghost-foreground)] aria-expanded:bg-muted aria-expanded:text-[var(--button-ghost-foreground)] dark:hover:bg-muted/50",
        danger:
          "h-[var(--button-primary-height)] rounded-[var(--button-primary-radius)] bg-destructive/10 px-[var(--button-primary-padding-inline)] py-0 font-bold text-destructive hover:-translate-y-[var(--button-hover-lift)] hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      surface: {
        default: "",
        panel:
          "border-[var(--border-control-on-media)] bg-[var(--surface-control-on-media)] text-[var(--text-on-media)]",
        notification:
          "border-[var(--notification-border)] bg-[var(--notification-control-background)] text-[var(--notification-control-foreground)] hover:bg-[var(--notification-card-hover-background)] hover:text-[var(--notification-foreground)]",
      },
      size: {
        default: "",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        table: "h-8 gap-1.5 rounded-[10px] px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-12 gap-2 rounded-2xl px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
      selected: {
        true: "border-[var(--asset-selection-border)] bg-[var(--asset-selection-background)] text-[var(--asset-selection-foreground)] shadow-[var(--asset-selection-underline-shadow)] hover:bg-[var(--asset-selection-background-hover)] hover:text-[var(--asset-selection-foreground)]",
        false: "",
      },
    },
    compoundVariants: [
      {
        variant: "ghost",
        size: "default",
        className:
          "h-[var(--button-ghost-height)] rounded-[var(--button-ghost-radius)] border border-[var(--line)] bg-[var(--button-ghost-background)] px-[var(--button-ghost-padding-inline)] py-0 font-semibold hover:-translate-y-[var(--button-hover-lift)] hover:bg-[var(--button-ghost-hover-background)]",
      },
    ],
    defaultVariants: {
      variant: "default",
      surface: "default",
      size: "default",
      selected: false,
    },
  }
)

type ButtonProps = React.ComponentPropsWithoutRef<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  className,
  variant = "default",
  surface = "default",
  size = "default",
  selected = false,
  asChild = false,
  ...props
}, ref) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      ref={ref}
      data-slot="button"
      data-variant={variant}
      data-surface={surface}
      data-size={size}
      className={cn(buttonVariants({ variant, surface, size, selected, className }))}
      {...props}
    />
  )
})

export { Button, buttonVariants }
export type { ButtonProps }
