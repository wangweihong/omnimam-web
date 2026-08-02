import { fireEvent, render, screen } from "@testing-library/react"
import { Bell } from "lucide-react"
import { describe, expect, it } from "vitest"

import { IconButton, IconButtonIndicator, iconButtonVariants } from "./icon-button"
import { TooltipProvider } from "./tooltip"

function renderIconButton(node: React.ReactNode) {
  return render(<TooltipProvider delayDuration={0}>{node}</TooltipProvider>)
}

describe("IconButton", () => {
  it("uses the exact Demo geometry, theme surfaces, and interaction tokens", () => {
    const classes = iconButtonVariants()

    expect(classes).toContain("size-[var(--icon-button-size)]")
    expect(classes).toContain("rounded-[var(--icon-button-radius)]")
    expect(classes).toContain("border-[var(--line)]")
    expect(classes).toContain("bg-[var(--icon-button-background)]")
    expect(classes).toContain("hover:-translate-y-[var(--icon-button-hover-lift)]")
    expect(classes).toContain("hover:bg-[var(--icon-button-hover-background)]")
    expect(classes).toContain("active:translate-y-0")
    expect(classes).toContain("disabled:translate-y-0")
  })

  it("provides an accessible name, keyboard tooltip, and button default type", async () => {
    renderIconButton(
      <IconButton label="Notifications">
        <Bell />
      </IconButton>,
    )

    const button = screen.getByRole("button", { name: "Notifications" })
    expect(button).toHaveAttribute("type", "button")
    expect(button).toHaveAttribute("data-slot", "icon-button")
    expect(button).toHaveClass(
      "focus-visible:ring-[length:var(--button-focus-ring-width)]",
      "disabled:opacity-[var(--button-disabled-opacity)]",
    )
    fireEvent.focus(button)
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Notifications")
  })

  it("preserves its accessible name and fixed geometry when disabled", () => {
    renderIconButton(
      <IconButton label="Unavailable" disabled>
        <Bell />
      </IconButton>,
    )

    const button = screen.getByRole("button", { name: "Unavailable" })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute("title", "Unavailable")
    expect(button).toHaveClass(
      "size-[var(--icon-button-size)]",
      "disabled:opacity-[var(--button-disabled-opacity)]",
      "disabled:bg-[var(--icon-button-background)]",
    )
  })

  it("offers a compact table size without changing the default geometry", () => {
    renderIconButton(
      <IconButton label="Next page" size="table">
        <Bell />
      </IconButton>,
    )

    expect(screen.getByRole("button", { name: "Next page" })).toHaveClass("size-8", "rounded-[9px]")
    expect(iconButtonVariants()).toContain("size-[var(--icon-button-size)]")
  })

  it("renders the Demo notification dot without exposing duplicate speech", () => {
    renderIconButton(
      <IconButton label="Notifications" tooltip={false}>
        <Bell />
        <IconButtonIndicator data-testid="indicator" />
      </IconButton>,
    )

    expect(screen.getByTestId("indicator")).toHaveAttribute("aria-hidden", "true")
    expect(screen.getByTestId("indicator")).toHaveClass(
      "size-[var(--icon-button-indicator-size)]",
      "right-[var(--icon-button-indicator-inset)]",
      "top-[var(--icon-button-indicator-inset)]",
      "bg-[var(--danger)]",
    )
  })
})
