import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import {
  ModuleCard,
  moduleCardArrowVariants,
  moduleCardIconVariants,
  moduleCardVariants,
} from "./module-card"

const requiredProps = {
  description: "统一管理图片、视频、音频、文档及其衍生表示。",
  icon: "◫",
  meta: "12.8k 项",
  status: "正常",
  title: "素材库",
}

describe("ModuleCard", () => {
  it("maps the Demo surface, geometry, blur, shadow, and motion", () => {
    const classes = moduleCardVariants()

    expect(classes).toContain("min-h-[var(--module-card-min-height)]")
    expect(classes).toContain("rounded-[var(--module-card-radius)]")
    expect(classes).toContain("p-[var(--module-card-padding)]")
    expect(classes).toContain("backdrop-blur-[var(--module-card-backdrop-blur)]")
    expect(classes).toContain("[box-shadow:var(--shadow-module-card)]")
    expect(classes).toContain("[transition:var(--module-card-transition)]")
    expect(classes).toContain("hover:[transform:translateY(var(--module-card-hover-offset))]")
    expect(classes).toContain("hover:[box-shadow:var(--shadow-module-card-hover)]")
    expect(classes).toContain("hover:border-[var(--module-card-hover-border)]")
  })

  it("maps the fixed icon and decorative treatment", () => {
    const cardClasses = moduleCardVariants({ tone: "blue" })
    const iconClasses = moduleCardIconVariants()

    expect(cardClasses).toContain("[--module-card-accent:var(--module-card-accent-blue)]")
    expect(cardClasses).toContain("[--module-card-tint:var(--module-card-tint-blue)]")
    expect(cardClasses).toContain("after:size-[var(--module-card-decoration-size)]")
    expect(cardClasses).toContain("after:[transform:var(--module-card-decoration-transform)]")
    expect(cardClasses).toContain(
      "hover:after:[transform:var(--module-card-decoration-hover-transform)]",
    )
    expect(iconClasses).toContain("size-[var(--module-card-icon-size)]")
    expect(iconClasses).toContain("rounded-[var(--module-card-icon-radius)]")
    expect(iconClasses).toContain("text-[length:var(--module-card-icon-font-size)]")
    expect(iconClasses).toContain("[box-shadow:var(--shadow-module-card-icon)]")
  })

  it("renders the complete Demo content hierarchy and reuses StatusPill", () => {
    render(<ModuleCard {...requiredProps} />)

    const card = screen.getByRole("button", { name: /素材库/ })

    expect(card).toHaveAttribute("type", "button")
    expect(card).toHaveAttribute("data-slot", "module-card")
    expect(card).toHaveAttribute("data-tone", "green")
    expect(card.querySelector('[data-slot="module-card-icon"]')).toHaveTextContent("◫")
    expect(card.querySelector('[data-slot="module-card-title"]')).toHaveTextContent("素材库")
    expect(card.querySelector('[data-slot="module-card-description"]')).toHaveTextContent(
      requiredProps.description,
    )
    expect(card.querySelector('[data-slot="module-card-status"]')).toHaveTextContent("正常")
    expect(card.querySelector('[data-slot="module-card-meta-value"]')).toHaveTextContent("12.8k 项")
    expect(card.querySelector('[data-slot="module-card-title"]')).toHaveClass(
      "leading-[var(--module-card-title-line-height)]",
    )
    expect(card.querySelector('[data-slot="module-card-meta"]')).toHaveClass(
      "leading-[var(--module-card-meta-line-height)]",
    )
  })

  it("makes hover-equivalent active state controlled and lets disabled dominate", () => {
    const activeClasses = moduleCardVariants({ active: true, disabled: false })
    const disabledClasses = moduleCardVariants({ active: true, disabled: true })

    expect(activeClasses).toContain("[transform:translateY(var(--module-card-hover-offset))]")
    expect(activeClasses).toContain("[box-shadow:var(--shadow-module-card-hover)]")
    expect(moduleCardArrowVariants({ active: true })).toContain(
      "[transform:var(--module-card-arrow-hover-transform)]",
    )
    expect(moduleCardArrowVariants({ active: true })).toContain(
      "[--module-card-arrow-color:var(--module-card-foreground)]",
    )
    expect(disabledClasses.split(/\s+/)).not.toContain(
      "[transform:translateY(var(--module-card-hover-offset))]",
    )

    const { container } = render(<ModuleCard {...requiredProps} active disabled />)

    const card = container.querySelector('[data-slot="module-card"]')
    expect(card).not.toBeNull()
    expect(card).toBeDisabled()
    expect(card).not.toHaveAttribute("data-active")
    expect(card).toHaveClass(
      "disabled:pointer-events-none",
      "disabled:opacity-[var(--module-card-disabled-opacity)]",
    )
  })

  it("provides focus-visible and keeps component geometry responsive-invariant", () => {
    const classes = moduleCardVariants()

    expect(classes).toContain("focus-visible:[outline:var(--module-card-focus-outline)]")
    expect(classes).not.toContain("min-[921px]")
    expect(classes).not.toContain("max-[1180px]")
    expect(classes).not.toContain("max-[920px]")
    expect(classes).not.toContain("max-[640px]")
  })
})
