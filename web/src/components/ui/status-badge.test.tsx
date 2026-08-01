import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { getStatusTone, StatusBadge } from "./status-badge"

describe("StatusBadge", () => {
  it("preserves the existing status to tone mapping", () => {
    expect(getStatusTone("running")).toBe("good")
    expect(getStatusTone("failed")).toBe("bad")
    expect(getStatusTone("pending")).toBe("muted")
  })

  it("allows an existing caller label and tone without changing visible copy", () => {
    render(<StatusBadge value="enabled" tone="bad" label="ON" />)

    const badge = screen.getByText("ON")
    const dot = badge.querySelector('[data-slot="status-pill-dot"]')

    expect(badge).toHaveAttribute("data-slot", "status-badge")
    expect(badge).toHaveAttribute("data-tone", "bad")
    expect(dot).toHaveClass("bg-[var(--status-pill-dot-bad)]")
  })
})
