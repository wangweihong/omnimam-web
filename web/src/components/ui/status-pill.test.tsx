import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { StatusPill, statusPillDotVariants, statusPillVariants } from "./status-pill"

describe("StatusPill", () => {
  it("maps the Demo geometry, typography, and non-destructive interaction states", () => {
    const classes = statusPillVariants()

    expect(classes).toContain("gap-[var(--status-pill-gap)]")
    expect(classes).toContain("rounded-[var(--status-pill-radius)]")
    expect(classes).toContain("px-[var(--status-pill-padding-inline)]")
    expect(classes).toContain("py-[var(--status-pill-padding-block)]")
    expect(classes).toContain("text-[length:var(--status-pill-font-size)]")
    expect(classes).toContain("font-[var(--status-pill-font-weight)]")
    expect(classes).toContain("hover:bg-[var(--status-pill-background)]")
    expect(classes).toContain("active:bg-[var(--status-pill-background)]")
    expect(classes).toContain("focus-visible:[outline:var(--status-pill-focus-outline)]")
  })

  it("renders the Demo green status dot by default", () => {
    render(<StatusPill>正常</StatusPill>)

    const pill = screen.getByText("正常")
    const dot = pill.querySelector('[data-slot="status-pill-dot"]')

    expect(pill).toHaveAttribute("data-tone", "good")
    expect(dot).toHaveAttribute("aria-hidden", "true")
    expect(dot).toHaveClass("size-[var(--status-pill-dot-size)]")
    expect(dot).toHaveClass("rounded-[50%]")
    expect(dot).toHaveClass("bg-[var(--status-pill-dot-good)]")
  })

  it("uses only Demo palette roles for existing status tones", () => {
    expect(statusPillDotVariants({ tone: "muted" })).toContain(
      "bg-[var(--status-pill-dot-muted)]",
    )
    expect(statusPillDotVariants({ tone: "good" })).toContain(
      "bg-[var(--status-pill-dot-good)]",
    )
    expect(statusPillDotVariants({ tone: "bad" })).toContain(
      "bg-[var(--status-pill-dot-bad)]",
    )
  })

  it("supports disabled and focus-visible states when an owner makes it focusable", () => {
    render(<StatusPill disabled tabIndex={0}>Unavailable</StatusPill>)

    expect(screen.getByText("Unavailable")).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByText("Unavailable")).toHaveClass(
      "pointer-events-none",
      "opacity-[var(--status-pill-disabled-opacity)]",
    )
  })

  it("keeps Demo geometry invariant at responsive breakpoints", () => {
    const classes = statusPillVariants()

    expect(classes).not.toContain("min-[921px]")
    expect(classes).not.toContain("max-sm")
  })
})
