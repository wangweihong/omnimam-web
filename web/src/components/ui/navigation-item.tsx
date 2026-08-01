import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"
import { Badge } from "./badge"

const navigationItemVariants = cva(
  "group/navigation-item relative grid w-full min-w-0 min-h-[var(--navigation-item-min-height)] grid-cols-[var(--navigation-item-icon-column-width)_minmax(0,1fr)_auto] items-center gap-[var(--navigation-item-gap)] overflow-hidden rounded-[var(--navigation-item-radius)] border-0 bg-transparent px-[var(--navigation-item-padding-inline)] py-[var(--navigation-item-padding-block)] font-sans text-left text-[var(--navigation-item-foreground)] no-underline shadow-none outline-none [transition:var(--navigation-item-transition)] hover:translate-x-[var(--navigation-item-hover-offset)] hover:bg-[var(--navigation-item-hover-background)] hover:text-[var(--navigation-item-hover-foreground)] focus-visible:[outline:var(--navigation-item-focus-outline)] focus-visible:outline-offset-0 active:bg-[var(--navigation-item-hover-background)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:translate-x-0 disabled:opacity-[var(--navigation-item-disabled-opacity)] aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:translate-x-0 aria-disabled:opacity-[var(--navigation-item-disabled-opacity)] data-[active=true]:bg-[var(--navigation-item-active-background)] data-[active=true]:text-[var(--navigation-item-active-foreground)] data-[active=true]:shadow-[var(--shadow-navigation-item-active)]",
  {
    variants: {
      depth: {
        root: "",
        child:
          "ml-[var(--navigation-item-child-indent)] w-[calc(100%-var(--navigation-item-child-indent))]",
      },
      collapsed: {
        true:
          "min-[921px]:grid-cols-[var(--navigation-item-icon-column-width)_0_0] min-[921px]:justify-center min-[921px]:gap-0 min-[921px]:px-[var(--navigation-item-collapsed-padding-inline)]",
        false: "",
      },
    },
    defaultVariants: {
      depth: "root",
      collapsed: false,
    },
  },
)

type NavigationItemProps = React.ComponentPropsWithoutRef<"button"> &
  VariantProps<typeof navigationItemVariants> & {
    active?: boolean
    asChild?: boolean
  }

const NavigationItem = React.forwardRef<HTMLButtonElement, NavigationItemProps>(
  function NavigationItem(
    {
      active = false,
      asChild = false,
      className,
      collapsed = false,
      depth = "root",
      type = "button",
      ...props
    },
    ref,
  ) {
    const Comp = asChild ? Slot.Root : "button"

    return (
      <Comp
        ref={ref}
        data-slot="navigation-item"
        data-active={active ? "true" : undefined}
        data-collapsed={collapsed ? "true" : "false"}
        data-depth={depth}
        type={asChild ? undefined : type}
        className={cn(navigationItemVariants({ collapsed, depth, className }))}
        {...props}
      />
    )
  },
)

const NavigationItemIcon = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<"span">
>(function NavigationItemIcon({ className, ...props }, ref) {
  return (
    <span
      ref={ref}
      data-slot="navigation-item-icon"
      aria-hidden="true"
      className={cn(
        "grid size-[var(--navigation-item-icon-size)] shrink-0 place-items-center rounded-[var(--navigation-item-icon-radius)] bg-[var(--navigation-item-icon-background)] text-[length:var(--navigation-item-icon-font-size)] group-data-[active=true]/navigation-item:bg-[var(--navigation-item-active-icon-background)] [&_svg]:size-[var(--navigation-item-svg-size)]",
        className,
      )}
      {...props}
    />
  )
})

const NavigationItemLabel = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<"span">
>(function NavigationItemLabel({ className, ...props }, ref) {
  return (
    <span
      ref={ref}
      data-slot="navigation-item-label"
      className={cn(
        "min-w-0 max-w-[var(--navigation-item-label-max-width)] overflow-hidden whitespace-nowrap opacity-100 [transition:var(--navigation-item-label-transition)] min-[921px]:group-data-[collapsed=true]/navigation-item:max-w-0 min-[921px]:group-data-[collapsed=true]/navigation-item:opacity-0 min-[921px]:group-data-[collapsed=true]/navigation-item:pointer-events-none",
        className,
      )}
      {...props}
    />
  )
})

const NavigationItemTitle = React.forwardRef<
  HTMLElement,
  React.ComponentPropsWithoutRef<"strong">
>(function NavigationItemTitle({ className, ...props }, ref) {
  return (
    <strong
      ref={ref}
      data-slot="navigation-item-title"
      className={cn(
        "block overflow-hidden text-[length:var(--navigation-item-title-font-size)] leading-[var(--navigation-item-title-line-height)] font-[var(--navigation-item-title-font-weight)] text-ellipsis whitespace-nowrap",
        className,
      )}
      {...props}
    />
  )
})

const NavigationItemDescription = React.forwardRef<
  HTMLElement,
  React.ComponentPropsWithoutRef<"small">
>(function NavigationItemDescription({ className, ...props }, ref) {
  return (
    <small
      ref={ref}
      data-slot="navigation-item-description"
      className={cn(
        "mt-[var(--navigation-item-description-margin-top)] block overflow-hidden text-[length:var(--navigation-item-description-font-size)] leading-[var(--navigation-item-description-line-height)] text-current text-ellipsis whitespace-nowrap opacity-[var(--navigation-item-description-opacity)]",
        className,
      )}
      {...props}
    />
  )
})

const NavigationItemBadge = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<"span">
>(function NavigationItemBadge({ className, ...props }, ref) {
  return (
    <Badge
      ref={ref}
      data-slot="navigation-item-badge"
      className={cn(
        "group-data-[active=true]/navigation-item:bg-[var(--badge-active-background)] group-data-[active=true]/navigation-item:text-[var(--badge-active-foreground)] min-[921px]:group-data-[collapsed=true]/navigation-item:min-w-0 min-[921px]:group-data-[collapsed=true]/navigation-item:max-w-0 min-[921px]:group-data-[collapsed=true]/navigation-item:overflow-hidden min-[921px]:group-data-[collapsed=true]/navigation-item:px-0 min-[921px]:group-data-[collapsed=true]/navigation-item:opacity-0 min-[921px]:group-data-[collapsed=true]/navigation-item:pointer-events-none",
        className,
      )}
      {...props}
    />
  )
})

type NavigationItemTailProps = React.ComponentPropsWithoutRef<"span"> & {
  expanded?: boolean
}

const NavigationItemTail = React.forwardRef<HTMLSpanElement, NavigationItemTailProps>(
  function NavigationItemTail({ className, expanded, ...props }, ref) {
    return (
      <span
        ref={ref}
        data-slot="navigation-item-tail"
        data-expanded={expanded === undefined ? undefined : String(expanded)}
        aria-hidden="true"
        className={cn(
          "grid place-items-center opacity-100 [transition:var(--navigation-item-tail-transition)] data-[expanded=false]:-rotate-90 data-[expanded=true]:rotate-0 min-[921px]:group-data-[collapsed=true]/navigation-item:max-w-0 min-[921px]:group-data-[collapsed=true]/navigation-item:overflow-hidden min-[921px]:group-data-[collapsed=true]/navigation-item:opacity-0 min-[921px]:group-data-[collapsed=true]/navigation-item:pointer-events-none",
          className,
        )}
        {...props}
      />
    )
  },
)

export {
  NavigationItem,
  NavigationItemBadge,
  NavigationItemDescription,
  NavigationItemIcon,
  NavigationItemLabel,
  NavigationItemTail,
  NavigationItemTitle,
  navigationItemVariants,
}
export type { NavigationItemProps, NavigationItemTailProps }
