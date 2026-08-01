import { render, screen } from "@testing-library/react"
import { Moon } from "lucide-react"
import { describe, expect, it } from "vitest"

import { UtilityToggle, utilityToggleVariants } from "./utility-toggle"

describe("UtilityToggle", () => {
  it("maps the Demo default, hover, active, and responsive states to dedicated tokens", () => {
    const classes = utilityToggleVariants()

    expect(classes).toContain("h-[var(--utility-toggle-height)]")
    expect(classes).toContain("min-w-[var(--utility-toggle-min-width)]")
    expect(classes).toContain("rounded-[var(--utility-toggle-radius)]")
    expect(classes).toContain("bg-[var(--utility-toggle-background)]")
    expect(classes).toContain("hover:-translate-y-[var(--utility-toggle-hover-lift)]")
    expect(classes).toContain("hover:shadow-[var(--shadow-utility-toggle-hover)]")
    expect(classes).toContain("active:translate-y-0")
    expect(classes).toContain("max-[760.02px]:w-[var(--utility-toggle-compact-width)]")
  })

  it("renders the Demo icon and label slots with an accessible action name", () => {
    render(
      <UtilityToggle accessibleLabel="Change appearance" icon={<Moon />} label="Dark" />,
    )

    const button = screen.getByRole("button", { name: "Change appearance" })
    expect(button).toHaveAttribute("type", "button")
    expect(button).toHaveAttribute("data-slot", "utility-toggle")
    expect(button).toHaveClass(
      "focus-visible:ring-[length:var(--button-focus-ring-width)]",
      "max-[760.02px]:px-0",
    )
    expect(button.querySelector('[data-slot="utility-toggle-icon"]')).toHaveClass(
      "size-[var(--utility-toggle-icon-size)]",
      "rounded-[var(--utility-toggle-icon-radius)]",
      "bg-[var(--utility-toggle-icon-background)]",
    )
    expect(button.querySelector('[data-slot="utility-toggle-label"]')).toHaveClass(
      "max-[760.02px]:hidden",
    )
  })

  it("keeps the accessible name and stable visual state when disabled", () => {
    render(
      <UtilityToggle
        accessibleLabel="Unavailable appearance"
        icon={<Moon />}
        label="Dark"
        disabled
      />,
    )

    expect(screen.getByRole("button", { name: "Unavailable appearance" })).toHaveClass(
      "disabled:opacity-[var(--button-disabled-opacity)]",
      "disabled:translate-y-0",
      "disabled:bg-[var(--utility-toggle-background)]",
    )
  })
})
