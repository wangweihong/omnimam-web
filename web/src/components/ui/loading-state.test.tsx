import { render, screen } from "@testing-library/react"
import { LoaderCircle } from "lucide-react"
import { describe, expect, it } from "vitest"

import { LoadingState } from "./loading-state"

describe("LoadingState", () => {
  it("composes EmptyState geometry and exposes indicator layout explicitly", () => {
    render(
      <LoadingState variant="row" inTable withIndicator>
        <LoaderCircle aria-hidden="true" />
        Loading
      </LoadingState>
    )

    const state = screen.getByText("Loading")
    expect(state).toHaveAttribute("data-slot", "loading-state")
    expect(state).toHaveAttribute("data-variant", "row")
    expect(state).toHaveAttribute("data-with-indicator", "true")
  })
})
