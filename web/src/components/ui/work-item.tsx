import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const workItemVariants = cva(
  "grid w-full min-w-0 appearance-none grid-cols-[var(--work-item-thumbnail-column)_minmax(0,1fr)_auto] items-center gap-[var(--work-item-gap)] border-x-0 border-t-0 border-b border-solid border-[var(--work-item-border)] bg-transparent px-[var(--work-item-padding-inline)] py-[var(--work-item-padding-block)] text-left font-sans text-[var(--work-item-foreground)] outline-none [transition:var(--work-item-transition)] last:border-b-0 hover:bg-[var(--work-item-hover-background)] active:bg-[var(--work-item-hover-background)] focus-visible:[outline:var(--work-item-focus-outline)] focus-visible:outline-offset-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-[var(--work-item-disabled-opacity)] max-[640px]:grid-cols-[var(--work-item-thumbnail-column-mobile)_minmax(0,1fr)]",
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
    },
    compoundVariants: [
      {
        active: true,
        disabled: false,
        className: "bg-[var(--work-item-hover-background)]",
      },
    ],
    defaultVariants: {
      active: false,
      disabled: false,
    },
  },
)

const workItemThumbnailVariants = cva(
  "grid size-[var(--work-item-thumbnail-size)] shrink-0 place-items-center rounded-[var(--work-item-thumbnail-radius)] text-[length:var(--work-item-thumbnail-font-size)] leading-[var(--work-item-thumbnail-line-height)] font-[var(--work-item-thumbnail-font-weight)] text-[var(--work-item-thumbnail-foreground)] [background:var(--work-item-thumbnail-gradient),var(--work-item-thumbnail-background)]",
  {
    variants: {
      tone: {
        neutral: "[--work-item-thumbnail-background:var(--work-item-thumbnail-neutral)]",
        blue: "[--work-item-thumbnail-background:var(--work-item-thumbnail-blue)]",
        purple: "[--work-item-thumbnail-background:var(--work-item-thumbnail-purple)]",
        green: "[--work-item-thumbnail-background:var(--work-item-thumbnail-green)]",
        orange: "[--work-item-thumbnail-background:var(--work-item-thumbnail-orange)]",
        lavender: "[--work-item-thumbnail-background:var(--work-item-thumbnail-lavender)]",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
)

type WorkItemProps = Omit<React.ComponentPropsWithoutRef<"button">, "title"> &
  VariantProps<typeof workItemVariants> &
  VariantProps<typeof workItemThumbnailVariants> & {
    meta: React.ReactNode
    thumbnail: React.ReactNode
    title: React.ReactNode
    trailing: React.ReactNode
  }

const WorkItem = React.forwardRef<HTMLButtonElement, WorkItemProps>(function WorkItem(
  {
    active = false,
    className,
    disabled = false,
    meta,
    thumbnail,
    title,
    tone = "neutral",
    trailing,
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
      data-slot="work-item"
      data-active={isActive ? "true" : undefined}
      data-tone={tone}
      className={cn(workItemVariants({ active: isActive, disabled }), className)}
    >
      <span
        data-slot="work-item-thumbnail"
        aria-hidden="true"
        className={workItemThumbnailVariants({ tone })}
      >
        {thumbnail}
      </span>
      <span data-slot="work-item-info">
        <strong
          data-slot="work-item-title"
          className="block text-[length:var(--work-item-title-font-size)] leading-[var(--work-item-title-line-height)] font-[var(--work-item-title-font-weight)] tracking-[var(--work-item-title-letter-spacing)]"
        >
          {title}
        </strong>
        <span
          data-slot="work-item-meta"
          className="mt-[var(--work-item-meta-margin-top)] block text-[length:var(--work-item-meta-font-size)] leading-[var(--work-item-meta-line-height)] font-[var(--work-item-meta-font-weight)] tracking-[var(--work-item-meta-letter-spacing)] text-[var(--work-item-muted-foreground)]"
        >
          {meta}
        </span>
      </span>
      <span
        data-slot="work-item-trailing"
        className="max-[640px]:col-start-2 max-[640px]:row-start-2"
      >
        {trailing}
      </span>
    </button>
  )
})

export { WorkItem, workItemThumbnailVariants, workItemVariants }
export type { WorkItemProps }
