import { render, screen } from "@testing-library/react"
import { AlertCircle } from "lucide-react"
import { describe, expect, it } from "vitest"

import { ErrorState } from "./error-state"

describe("ErrorState", () => {
  it("renders the existing title, message, and optional detail structure", () => {
    render(
      <ErrorState
        icon={<AlertCircle aria-hidden="true" />}
        title="Request failed"
        message="Try again"
        detail="HTTP 500"
      />
    )

    const state = screen.getByText("Request failed").closest("[data-slot='error-state']")
    expect(state).toHaveTextContent("Try again")
    expect(state).toHaveTextContent("HTTP 500")
  })
})
