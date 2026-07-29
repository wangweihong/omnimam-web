import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { EmptyState, emptyStateVariants } from "./empty-state"

describe("EmptyState", () => {
  it("keeps section, compact, and table row presentation explicit", () => {
    render(<EmptyState>Nothing here</EmptyState>)

    expect(screen.getByText("Nothing here")).toHaveAttribute("data-variant", "section")
    expect(emptyStateVariants({ variant: "section" })).toBe("")
    expect(emptyStateVariants({ variant: "compact" })).toContain("compact")
    expect(emptyStateVariants({ variant: "row", inTable: true })).toContain("tableRow")
  })

  it("preserves caller-owned layout classes", () => {
    render(
      <EmptyState variant="row" className="custom-layout">
        No rows
      </EmptyState>
    )

    expect(screen.getByText("No rows")).toHaveClass("custom-layout")
  })
})
