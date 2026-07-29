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

    expect(screen.getByText("ON")).toHaveAttribute("data-tone", "bad")
  })
})
