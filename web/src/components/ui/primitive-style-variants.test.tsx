import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { buttonVariants, Button } from "./button"
import { dialogContentVariants } from "./dialog"
import { inputVariants, Input } from "./input"
import { selectTriggerVariants } from "./select"
import { textareaVariants, Textarea } from "./textarea"

describe("shadcn primitive style variants", () => {
  it("keeps the default control variants unchanged and on the UI font role", () => {
    render(
      <>
        <Button>Default button</Button>
        <Input aria-label="Default input" />
        <Textarea aria-label="Default textarea" />
      </>
    )

    expect(screen.getByRole("button", { name: "Default button" })).toHaveAttribute("data-variant", "default")
    expect(screen.getByRole("textbox", { name: "Default input" })).toHaveAttribute("data-variant", "default")
    expect(screen.getByRole("textbox", { name: "Default textarea" })).toHaveClass("font-sans")
  })

  it("exposes the named reusable style differences through CVA", () => {
    expect(inputVariants({ variant: "toolbar" })).toContain("bg-card")
    expect(inputVariants({ variant: "compact" })).toContain("h-7")
    expect(inputVariants({ variant: "panel" })).toContain("min-h-[38px]")
    expect(textareaVariants({ variant: "code", size: "compact" })).toContain("font-mono")
    expect(selectTriggerVariants({ variant: "toolbar", size: "compact" })).toContain("text-xs")
    expect(dialogContentVariants({ variant: "panel" })).toContain("sm:max-w-[768px]")
    expect(buttonVariants({ variant: "danger", surface: "panel" })).toContain("text-destructive")
    expect(buttonVariants({ variant: "danger", surface: "panel" })).toContain("--surface-control-on-media")
    expect(buttonVariants({ size: "table" })).toContain("h-8")
  })

  it("maps the shared Button primary and ghost states to the Demo tokens", () => {
    const primary = buttonVariants({ variant: "default" })
    const outline = buttonVariants({ variant: "outline" })
    const ghost = buttonVariants({ variant: "ghost" })

    expect(primary).toContain("h-[var(--button-primary-height)]")
    expect(primary).toContain("border-0")
    expect(primary).toContain("py-0")
    expect(primary).toContain("bg-[var(--button-primary-background)]")
    expect(primary).toContain("hover:-translate-y-[var(--button-hover-lift)]")
    expect(primary).toContain("hover:shadow-[var(--shadow-button-primary-hover)]")
    expect(outline).toContain("h-[var(--button-ghost-height)]")
    expect(outline).toContain("border-[var(--line)]")
    expect(outline).toContain("py-0")
    expect(outline).toContain("bg-[var(--button-ghost-background)]")
    expect(outline).toContain("hover:bg-[var(--button-ghost-hover-background)]")
    expect(ghost).toContain("h-[var(--button-ghost-height)]")
    expect(ghost).toContain("border-[var(--line)]")
  })

  it("keeps focus-visible, active, disabled, and narrow-container behavior on every Button", () => {
    render(<Button disabled>Unavailable</Button>)

    expect(screen.getByRole("button", { name: "Unavailable" })).toHaveClass(
      "max-w-full",
      "focus-visible:ring-[length:var(--button-focus-ring-width)]",
      "active:not-aria-[haspopup]:translate-y-0",
      "disabled:opacity-[var(--button-disabled-opacity)]"
    )
  })
})
