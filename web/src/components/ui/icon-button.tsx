import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

import { Button, type ButtonProps } from "./button"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"

const iconButtonVariants = cva(
  "relative size-[var(--icon-button-size)] max-w-full rounded-[var(--icon-button-radius)] border border-[var(--line)] bg-[var(--icon-button-background)] p-0 text-[var(--icon-button-foreground)] shadow-none transition-all duration-[var(--icon-button-transition-duration)] ease-[var(--icon-button-transition-easing)] hover:-translate-y-[var(--icon-button-hover-lift)] hover:bg-[var(--icon-button-hover-background)] hover:text-[var(--icon-button-foreground)] active:translate-y-0 active:bg-[var(--icon-button-hover-background)] disabled:translate-y-0 disabled:bg-[var(--icon-button-background)] disabled:text-[var(--icon-button-foreground)] [&_svg:not([class*='size-'])]:size-[var(--icon-button-icon-size)]",
  {
    variants: {
      size: {
        default: "",
        table: "size-8 rounded-[9px] [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      size: "default",
    },
  },
)

type IconButtonProps = Omit<
  ButtonProps,
  "aria-label" | "asChild" | "children" | "size" | "surface" | "variant"
> &
  VariantProps<typeof iconButtonVariants> & {
    children: React.ReactNode
    label: string
    tooltip?: React.ReactNode | false
  }

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { children, className, disabled, label, size = "default", title, tooltip = label, type = "button", ...props },
  ref,
) {
  const button = (
    <Button
      ref={ref}
      data-slot="icon-button"
      variant="ghost"
      size={size === "table" ? "icon" : "icon-lg"}
      type={type}
      aria-label={label}
      disabled={disabled}
      title={title ?? (disabled && typeof tooltip === "string" ? tooltip : undefined)}
      className={cn(iconButtonVariants({ size, className }))}
      {...props}
    >
      {children}
    </Button>
  )

  if (tooltip === false) return button

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  )
})

const IconButtonIndicator = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<"span">
>(function IconButtonIndicator({ className, ...props }, ref) {
  return (
    <span
      ref={ref}
      data-slot="icon-button-indicator"
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute right-[var(--icon-button-indicator-inset)] top-[var(--icon-button-indicator-inset)] size-[var(--icon-button-indicator-size)] rounded-full bg-[var(--danger)] shadow-[0_0_0_var(--icon-button-indicator-ring-width)_var(--icon-button-indicator-ring-color)]",
        className,
      )}
      {...props}
    />
  )
})

export { IconButton, IconButtonIndicator, iconButtonVariants }
export type { IconButtonProps }
