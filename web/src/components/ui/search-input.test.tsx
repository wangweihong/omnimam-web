import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { SearchInput, searchInputVariants } from "./search-input"

describe("SearchInput", () => {
  it("maps the Demo default, hover, active, focus-visible, and responsive states to dedicated tokens", () => {
    const classes = searchInputVariants()

    expect(classes).toContain("h-[var(--search-input-height)]")
    expect(classes).toContain("rounded-[var(--search-input-radius)]")
    expect(classes).toContain("bg-[var(--search-input-background)]")
    expect(classes).toContain("shadow-[var(--shadow-search-input)]")
    expect(classes).toContain("hover:bg-[var(--search-input-background)]")
    expect(classes).toContain("active:border-[var(--search-input-focus-border)]")
    expect(classes).toContain("focus-visible:border-[var(--search-input-focus-border)]")
    expect(classes).toContain("focus-visible:shadow-[var(--shadow-search-input-focus)]")
    expect(classes).toContain("max-[640.02px]:pr-[var(--search-input-padding-right-mobile)]")
  })

  it("renders the Demo icon and shortcut with an explicit accessible label", () => {
    render(<SearchInput label="Search navigation" placeholder="Search…" />)

    const input = screen.getByRole("searchbox", { name: "Search navigation" })
    const root = input.closest('[data-slot="search-input"]')

    expect(input).toHaveAttribute("type", "search")
    expect(input).toHaveAttribute("aria-keyshortcuts", "Meta+K Control+K")
    expect(root?.querySelector('[data-slot="search-input-icon"]')).toHaveTextContent("⌕")
    expect(root?.querySelector('[data-slot="search-input-shortcut"]')).toHaveClass(
      "right-[var(--search-input-shortcut-right)]",
      "max-[640.02px]:hidden",
    )
  })

  it("keeps the full visual unit stable and unavailable when disabled", () => {
    render(<SearchInput label="Unavailable search" disabled />)

    const input = screen.getByRole("searchbox", { name: "Unavailable search" })
    expect(input).toBeDisabled()
    expect(input).toHaveClass(
      "disabled:pointer-events-none",
      "disabled:cursor-not-allowed",
      "disabled:bg-[var(--search-input-background)]",
    )
    expect(input.closest('[data-slot="search-input"]')).toHaveAttribute("data-disabled", "true")
    expect(input.closest('[data-slot="search-input"]')).toHaveClass(
      "data-[disabled=true]:cursor-not-allowed",
      "data-[disabled=true]:opacity-[var(--search-input-disabled-opacity)]",
    )
  })
})
