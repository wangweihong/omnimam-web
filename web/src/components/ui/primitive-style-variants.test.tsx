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
  })
})
