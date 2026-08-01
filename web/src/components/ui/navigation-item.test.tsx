import { render, screen } from "@testing-library/react"
import { Archive, ChevronDown } from "lucide-react"
import { describe, expect, it } from "vitest"

import {
  NavigationItem,
  NavigationItemBadge,
  NavigationItemDescription,
  NavigationItemIcon,
  NavigationItemLabel,
  NavigationItemTail,
  NavigationItemTitle,
  navigationItemVariants,
} from "./navigation-item"

describe("NavigationItem", () => {
  it("maps the Demo geometry and default, hover, active, focus-visible, and disabled states", () => {
    const classes = navigationItemVariants()

    expect(classes).toContain("min-h-[var(--navigation-item-min-height)]")
    expect(classes).toContain("rounded-[var(--navigation-item-radius)]")
    expect(classes).toContain("px-[var(--navigation-item-padding-inline)]")
    expect(classes).toContain("py-[var(--navigation-item-padding-block)]")
    expect(classes).toContain("hover:translate-x-[var(--navigation-item-hover-offset)]")
    expect(classes).toContain("data-[active=true]:bg-[var(--navigation-item-active-background)]")
    expect(classes).toContain("focus-visible:[outline:var(--navigation-item-focus-outline)]")
    expect(classes).toContain("disabled:opacity-[var(--navigation-item-disabled-opacity)]")
  })

  it("renders the shared Demo icon, label, description, and badge", () => {
    render(
      <NavigationItem active aria-label="Asset library">
        <NavigationItemIcon><Archive /></NavigationItemIcon>
        <NavigationItemLabel>
          <NavigationItemTitle>Asset library</NavigationItemTitle>
          <NavigationItemDescription>Assets and collections</NavigationItemDescription>
        </NavigationItemLabel>
        <NavigationItemBadge>12.8k</NavigationItemBadge>
      </NavigationItem>,
    )

    const item = screen.getByRole("button", { name: "Asset library" })
    expect(item).toHaveAttribute("type", "button")
    expect(item).toHaveAttribute("data-active", "true")
    expect(item).toHaveAttribute("data-collapsed", "false")
    expect(screen.getByText("Asset library")).toHaveClass(
      "text-[length:var(--navigation-item-title-font-size)]",
      "font-[var(--navigation-item-title-font-weight)]",
    )
    expect(screen.getByText("12.8k")).toHaveClass(
      "group-data-[active=true]/navigation-item:bg-[var(--badge-active-background)]",
    )
    expect(screen.getByText("12.8k")).toHaveClass("min-w-[var(--badge-min-width)]")
  })

  it("renders the Demo trailing slot and expanded state", () => {
    render(
      <NavigationItem aria-label="Assets">
        <NavigationItemIcon><Archive /></NavigationItemIcon>
        <NavigationItemLabel><NavigationItemTitle>Assets</NavigationItemTitle></NavigationItemLabel>
        <NavigationItemTail expanded><ChevronDown /></NavigationItemTail>
      </NavigationItem>,
    )

    expect(screen.getByRole("button", { name: "Assets" }).querySelector(
      '[data-slot="navigation-item-tail"]',
    )).toHaveAttribute("data-expanded", "true")
  })

  it("preserves link semantics and applies desktop-only collapsed behavior", () => {
    render(
      <NavigationItem asChild collapsed>
        <a href="/assets">
          <NavigationItemIcon><Archive /></NavigationItemIcon>
          <NavigationItemLabel><NavigationItemTitle>Assets</NavigationItemTitle></NavigationItemLabel>
        </a>
      </NavigationItem>,
    )

    const link = screen.getByRole("link", { name: "Assets" })
    expect(link).toHaveAttribute("href", "/assets")
    expect(link).toHaveAttribute("data-collapsed", "true")
    expect(link).toHaveClass(
      "min-[921px]:grid-cols-[var(--navigation-item-icon-column-width)_0_0]",
    )
    expect(link.querySelector('[data-slot="navigation-item-label"]')).toHaveClass(
      "min-[921px]:group-data-[collapsed=true]/navigation-item:max-w-0",
    )
  })

  it("keeps a disabled item accessible and stationary", () => {
    render(
      <NavigationItem disabled aria-label="Unavailable">
        <NavigationItemIcon><Archive /></NavigationItemIcon>
        <NavigationItemLabel><NavigationItemTitle>Unavailable</NavigationItemTitle></NavigationItemLabel>
      </NavigationItem>,
    )

    expect(screen.getByRole("button", { name: "Unavailable" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Unavailable" })).toHaveClass(
      "disabled:pointer-events-none",
      "disabled:translate-x-0",
      "disabled:opacity-[var(--navigation-item-disabled-opacity)]",
    )
  })
})
