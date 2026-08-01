import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

import { StatusPill } from "./status-pill"

const moduleCardVariants = cva(
  "group/module-card relative min-h-[var(--module-card-min-height)] w-full min-w-0 appearance-none overflow-hidden rounded-[var(--module-card-radius)] border border-solid border-[var(--module-card-border)] bg-[var(--module-card-background)] p-[var(--module-card-padding)] text-left font-sans text-[var(--module-card-foreground)] [box-shadow:var(--shadow-module-card)] backdrop-blur-[var(--module-card-backdrop-blur)] outline-none [transition:var(--module-card-transition)] after:absolute after:right-[var(--module-card-decoration-right)] after:bottom-[var(--module-card-decoration-bottom)] after:size-[var(--module-card-decoration-size)] after:rounded-[var(--module-card-decoration-radius)] after:bg-[var(--module-card-tint)] after:content-[''] after:[transform:var(--module-card-decoration-transform)] after:[transition:var(--module-card-decoration-transition)] hover:border-[var(--module-card-hover-border)] hover:[box-shadow:var(--shadow-module-card-hover)] hover:[transform:translateY(var(--module-card-hover-offset))] hover:after:[transform:var(--module-card-decoration-hover-transform)] active:border-[var(--module-card-hover-border)] active:[box-shadow:var(--shadow-module-card-hover)] active:[transform:translateY(var(--module-card-hover-offset))] active:after:[transform:var(--module-card-decoration-hover-transform)] focus-visible:[outline:var(--module-card-focus-outline)] focus-visible:outline-offset-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-[var(--module-card-disabled-opacity)]",
  {
    variants: {
      active: {
        true: "",
        false: "",
      },
      disabled: {
        true: "",
        false: "",
      },
      tone: {
        green: "[--module-card-accent:var(--module-card-accent-green)] [--module-card-tint:var(--module-card-tint-green)]",
        blue: "[--module-card-accent:var(--module-card-accent-blue)] [--module-card-tint:var(--module-card-tint-blue)]",
        purple: "[--module-card-accent:var(--module-card-accent-purple)] [--module-card-tint:var(--module-card-tint-purple)]",
        amber: "[--module-card-accent:var(--module-card-accent-amber)] [--module-card-tint:var(--module-card-tint-amber)]",
        teal: "[--module-card-accent:var(--module-card-accent-teal)] [--module-card-tint:var(--module-card-tint-teal)]",
        orange: "[--module-card-accent:var(--module-card-accent-orange)] [--module-card-tint:var(--module-card-tint-orange)]",
        pink: "[--module-card-accent:var(--module-card-accent-pink)] [--module-card-tint:var(--module-card-tint-pink)]",
        gray: "[--module-card-accent:var(--module-card-accent-gray)] [--module-card-tint:var(--module-card-tint-gray)]",
      },
    },
    compoundVariants: [
      {
        active: true,
        disabled: false,
        className:
          "border-[var(--module-card-hover-border)] [box-shadow:var(--shadow-module-card-hover)] [transform:translateY(var(--module-card-hover-offset))] after:[transform:var(--module-card-decoration-hover-transform)]",
      },
    ],
    defaultVariants: {
      active: false,
      disabled: false,
      tone: "green",
    },
  },
)

const moduleCardIconVariants = cva(
  "grid size-[var(--module-card-icon-size)] shrink-0 place-items-center rounded-[var(--module-card-icon-radius)] bg-[var(--module-card-accent)] text-[length:var(--module-card-icon-font-size)] leading-none text-[var(--module-card-icon-foreground)] [box-shadow:var(--shadow-module-card-icon)] [&_svg]:size-[var(--module-card-icon-font-size)]",
)

const moduleCardArrowVariants = cva(
  "text-[length:var(--module-card-arrow-font-size)] leading-[var(--module-card-arrow-line-height)] text-[var(--module-card-arrow-color)] [transition:var(--module-card-arrow-transition)] group-hover/module-card:text-[var(--module-card-foreground)] group-hover/module-card:[transform:var(--module-card-arrow-hover-transform)] group-active/module-card:text-[var(--module-card-foreground)] group-active/module-card:[transform:var(--module-card-arrow-hover-transform)]",
  {
    variants: {
      active: {
        true: "[--module-card-arrow-color:var(--module-card-foreground)] [transform:var(--module-card-arrow-hover-transform)]",
        false: "[--module-card-arrow-color:var(--module-card-muted-foreground)]",
      },
    },
    defaultVariants: {
      active: false,
    },
  },
)

type ModuleCardProps = Omit<React.ComponentPropsWithoutRef<"button">, "title"> &
  VariantProps<typeof moduleCardVariants> & {
    arrow?: React.ReactNode
    description: React.ReactNode
    icon: React.ReactNode
    meta: React.ReactNode
    status: React.ReactNode
    title: React.ReactNode
  }

const ModuleCard = React.forwardRef<HTMLButtonElement, ModuleCardProps>(function ModuleCard(
  {
    active = false,
    arrow = "↗",
    className,
    description,
    disabled = false,
    icon,
    meta,
    status,
    title,
    tone = "green",
    type = "button",
    ...props
  },
  ref,
) {
  const isActive = Boolean(active && !disabled)

  return (
    <button
      {...props}
      ref={ref}
      type={type}
      disabled={disabled}
      data-slot="module-card"
      data-active={isActive ? "true" : undefined}
      data-tone={tone}
      className={cn(moduleCardVariants({ active: isActive, disabled, tone }), className)}
    >
      <span data-slot="module-card-top" className="flex items-start justify-between">
        <span data-slot="module-card-icon" aria-hidden="true" className={moduleCardIconVariants()}>
          {icon}
        </span>
        <span
          data-slot="module-card-arrow"
          aria-hidden="true"
          className={moduleCardArrowVariants({ active: isActive })}
        >
          {arrow}
        </span>
      </span>
      <span
        data-slot="module-card-title"
        className="mt-[var(--module-card-title-margin-top)] mb-[var(--module-card-title-margin-bottom)] block text-[length:var(--module-card-title-font-size)] leading-[var(--module-card-title-line-height)] font-[var(--module-card-title-font-weight)]"
      >
        {title}
      </span>
      <span
        data-slot="module-card-description"
        className="block max-w-[var(--module-card-description-max-width)] text-[length:var(--module-card-description-font-size)] leading-[var(--module-card-description-line-height)] font-normal text-[var(--module-card-muted-foreground)]"
      >
        {description}
      </span>
      <span
        data-slot="module-card-meta"
        className="relative z-(--z-index-raised) mt-[var(--module-card-meta-margin-top)] flex items-center gap-[var(--module-card-meta-gap)] text-[length:var(--module-card-meta-font-size)] leading-[var(--module-card-meta-line-height)] text-[var(--module-card-muted-foreground)]"
      >
        <StatusPill data-slot="module-card-status">{status}</StatusPill>
        <span data-slot="module-card-meta-value">{meta}</span>
      </span>
    </button>
  )
})

export { ModuleCard, moduleCardArrowVariants, moduleCardIconVariants, moduleCardVariants }
export type { ModuleCardProps }
