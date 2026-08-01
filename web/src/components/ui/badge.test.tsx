import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Badge, badgeVariants } from "./badge"

describe("Badge", () => {
  it("maps the Demo geometry, typography, and non-destructive hover state", () => {
    const classes = badgeVariants()

    expect(classes).toContain("min-w-[var(--badge-min-width)]")
    expect(classes).toContain("rounded-[var(--badge-radius)]")
    expect(classes).toContain("px-[var(--badge-padding-inline)]")
    expect(classes).toContain("py-[var(--badge-padding-block)]")
    expect(classes).toContain("text-[length:var(--badge-font-size)]")
    expect(classes).toContain("font-[var(--badge-font-weight)]")
    expect(classes).toContain("tracking-[var(--badge-letter-spacing)]")
    expect(classes).toContain("hover:opacity-100")
  })

  it("exposes the Demo active surface without changing badge semantics", () => {
    render(<Badge active>12.8k</Badge>)

    expect(screen.getByText("12.8k")).toHaveAttribute("data-active", "true")
    expect(screen.getByText("12.8k")).toHaveClass(
      "bg-[var(--badge-active-background)]",
      "text-[var(--badge-active-foreground)]",
    )
  })

  it("supports focus-visible and disabled states when an owner makes it focusable", () => {
    render(<Badge disabled tabIndex={0}>Unavailable</Badge>)

    expect(screen.getByText("Unavailable")).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByText("Unavailable")).toHaveClass(
      "focus-visible:[outline:var(--badge-focus-outline)]",
      "pointer-events-none",
      "opacity-[var(--badge-disabled-opacity)]",
    )
  })

  it("keeps the Demo geometry invariant instead of adding a Badge breakpoint", () => {
    const classes = badgeVariants()

    expect(classes).not.toContain("min-[921px]")
    expect(classes).not.toContain("max-w-full")
  })
})
