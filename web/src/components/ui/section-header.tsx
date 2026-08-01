import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const sectionHeaderVariants = cva(
  "m-0 mb-[var(--section-header-margin-bottom)] flex items-end justify-between gap-[var(--section-header-gap)] font-sans text-[var(--section-header-foreground)] opacity-100 outline-none hover:opacity-100 active:opacity-100 focus-visible:[outline:var(--section-header-focus-outline)] focus-visible:outline-offset-0",
  {
    variants: {
      active: {
        true: "opacity-100",
        false: "",
      },
      disabled: {
        true: "pointer-events-none cursor-not-allowed opacity-[var(--section-header-disabled-opacity)]",
        false: "",
      },
    },
    defaultVariants: {
      active: false,
      disabled: false,
    },
  },
)

type SectionHeaderProps = Omit<React.ComponentPropsWithoutRef<"div">, "title"> &
  VariantProps<typeof sectionHeaderVariants> & {
    actions?: React.ReactNode
    description?: React.ReactNode
    headingId?: string
    title: React.ReactNode
  }

const SectionHeader = React.forwardRef<HTMLDivElement, SectionHeaderProps>(function SectionHeader(
  {
    actions,
    active = false,
    className,
    description,
    disabled = false,
    headingId,
    title,
    ...props
  },
  ref,
) {
  const isActive = Boolean(active && !disabled)

  return (
    <div
      {...props}
      ref={ref}
      data-slot="section-header"
      data-active={isActive ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      aria-disabled={disabled || undefined}
      className={cn(sectionHeaderVariants({ active: isActive, disabled }), className)}
    >
      <div data-slot="section-header-title-group">
        <h2
          id={headingId}
          data-slot="section-header-title"
          className="m-0 text-[length:var(--section-header-title-font-size)] leading-[var(--section-header-title-line-height)] font-[var(--section-header-title-font-weight)] tracking-[var(--section-header-title-letter-spacing)]"
        >
          {title}
        </h2>
        {description !== undefined && description !== null ? (
          <p
            data-slot="section-header-description"
            className="mt-[var(--section-header-description-margin-top)] mb-0 text-[length:var(--section-header-description-font-size)] leading-[var(--section-header-description-line-height)] font-[var(--section-header-description-font-weight)] tracking-[var(--section-header-description-letter-spacing)] text-[var(--section-header-description-foreground)]"
          >
            {description}
          </p>
        ) : null}
      </div>
      {actions !== undefined && actions !== null ? (
        <span
          data-slot="section-header-actions"
          className="contents [&>*]:max-w-none [&>*]:[flex-shrink:1] [&>*]:whitespace-normal"
        >
          {actions}
        </span>
      ) : null}
    </div>
  )
})

export { SectionHeader, sectionHeaderVariants }
export type { SectionHeaderProps }
