import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const panelVariants = cva(
  "overflow-hidden rounded-[var(--panel-radius)] border border-solid border-[var(--panel-border)] bg-[var(--panel-background)] p-0 [box-shadow:var(--shadow-panel-component)] backdrop-blur-[var(--panel-backdrop-blur)] outline-none hover:border-[var(--panel-border)] hover:bg-[var(--panel-background)] hover:[box-shadow:var(--shadow-panel-component)] active:border-[var(--panel-border)] active:bg-[var(--panel-background)] active:[box-shadow:var(--shadow-panel-component)] focus-visible:[outline:var(--panel-focus-outline)] focus-visible:outline-offset-0",
  {
    variants: {
      active: {
        true: "border-[var(--panel-border)] bg-[var(--panel-background)] [box-shadow:var(--shadow-panel-component)]",
        false: "",
      },
      disabled: {
        true: "pointer-events-none cursor-not-allowed opacity-[var(--panel-disabled-opacity)]",
        false: "",
      },
    },
    defaultVariants: {
      active: false,
      disabled: false,
    },
  },
)

type PanelElement = "aside" | "div" | "section"

type PanelProps = React.ComponentPropsWithoutRef<"div"> &
  VariantProps<typeof panelVariants> & {
    as?: PanelElement
  }

function Panel({
  active = false,
  as: Component = "div",
  className,
  disabled = false,
  ...props
}: PanelProps) {
  return (
    <Component
      data-slot="panel"
      data-active={active ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      aria-disabled={disabled || undefined}
      className={cn(panelVariants({ active, disabled }), className)}
      {...props}
    />
  )
}

function PanelHeader({ className, ...props }: React.ComponentPropsWithoutRef<"header">) {
  return (
    <header
      data-slot="panel-header"
      className={cn(
        "flex items-center justify-between gap-[var(--panel-header-gap)] border-x-0 border-t-0 border-b border-solid border-[var(--panel-header-border)] px-[var(--panel-header-padding-inline)] py-[var(--panel-header-padding-block)]",
        className,
      )}
      {...props}
    />
  )
}

function PanelTitle({ className, ...props }: React.ComponentPropsWithoutRef<"h3">) {
  return (
    <h3
      data-slot="panel-title"
      className={cn(
        "m-0 text-[length:var(--panel-title-font-size)] leading-[var(--panel-title-line-height)] font-[var(--panel-title-font-weight)] text-[var(--panel-foreground)]",
        className,
      )}
      {...props}
    />
  )
}

function PanelMeta({ className, ...props }: React.ComponentPropsWithoutRef<"span">) {
  return (
    <span
      data-slot="panel-meta"
      className={cn(
        "text-[length:var(--panel-meta-font-size)] leading-[var(--panel-meta-line-height)] font-[var(--panel-meta-font-weight)] text-[var(--panel-meta-foreground)]",
        className,
      )}
      {...props}
    />
  )
}

export { Panel, PanelHeader, PanelMeta, PanelTitle, panelVariants }
export type { PanelProps }
