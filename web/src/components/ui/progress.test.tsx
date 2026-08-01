import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Progress, progressVariants } from "./progress"

describe("Progress", () => {
  it("maps the Demo geometry and non-destructive interaction states", () => {
    const classes = progressVariants()

    expect(classes).toContain("flex")
    expect(classes).toContain("w-full")
    expect(classes).toContain("min-w-[var(--progress-min-width)]")
    expect(classes).toContain("items-center")
    expect(classes).toContain("gap-[var(--progress-gap)]")
    expect(classes).toContain("hover:opacity-100")
    expect(classes).toContain("active:opacity-100")
    expect(classes).toContain("focus-visible:[outline:var(--progress-focus-outline)]")
  })

  it("renders the Demo track, indicator, label, and progressbar semantics", () => {
    const { container } = render(<Progress aria-label="工作进度" value={72} />)
    const progress = screen.getByRole("progressbar", { name: "工作进度" })
    const track = container.querySelector('[data-slot="progress-track"]')
    const indicator = container.querySelector('[data-slot="progress-indicator"]')
    const label = container.querySelector('[data-slot="progress-label"]')

    expect(progress).toHaveAttribute("aria-valuemin", "0")
    expect(progress).toHaveAttribute("aria-valuemax", "100")
    expect(progress).toHaveAttribute("aria-valuenow", "72")
    expect(progress).toHaveAttribute("aria-valuetext", "72%")
    expect(progress).toHaveStyle({ "--progress-value": "72%" })
    expect(track).toHaveClass(
      "w-[var(--progress-track-width)]",
      "h-[var(--progress-track-height)]",
      "rounded-[var(--progress-radius)]",
      "bg-[var(--progress-track-background)]",
    )
    expect(indicator).toHaveClass(
      "w-[var(--progress-value)]",
      "bg-[var(--progress-indicator-background)]",
    )
    expect(label).toHaveTextContent("72%")
    expect(label).toHaveClass(
      "w-[var(--progress-label-width)]",
      "text-right",
      "text-[length:var(--progress-label-font-size)]",
    )
  })

  it("clamps runtime width while supporting the Demo ready label", () => {
    const { rerender } = render(
      <Progress aria-label="应用状态" label="就绪" value={120} />,
    )
    const progress = screen.getByRole("progressbar", { name: "应用状态" })

    expect(progress).toHaveAttribute("aria-valuenow", "100")
    expect(progress).toHaveAttribute("aria-valuetext", "就绪")
    expect(progress).toHaveStyle({ "--progress-value": "100%" })
    expect(screen.getByText("就绪")).toBeInTheDocument()

    rerender(<Progress aria-label="素材进度" max={200} value={96} />)
    expect(screen.getByRole("progressbar", { name: "素材进度" })).toHaveStyle({
      "--progress-value": "48%",
    })
    expect(screen.getByText("48%")).toBeInTheDocument()
  })

  it("supports controlled active, focus-visible, and disabled states", () => {
    const activeClasses = progressVariants({ active: true, disabled: false })
    const disabledClasses = progressVariants({ active: true, disabled: true })

    expect(activeClasses).toContain("opacity-100")
    expect(disabledClasses).toContain("opacity-[var(--progress-disabled-opacity)]")

    const { container } = render(<Progress active disabled tabIndex={0} value={48} />)
    const progress = container.querySelector('[data-slot="progress"]')

    expect(progress).toHaveAttribute("aria-disabled", "true")
    expect(progress).not.toHaveAttribute("data-active")
    expect(progress).toHaveClass(
      "pointer-events-none",
      "opacity-[var(--progress-disabled-opacity)]",
    )
  })

  it("keeps Demo geometry invariant while filling its responsive grid slot", () => {
    const classes = progressVariants()

    expect(classes).toContain("w-full")
    expect(classes).not.toContain("max-[640px]")
    expect(classes).not.toContain("max-sm")
  })
})
