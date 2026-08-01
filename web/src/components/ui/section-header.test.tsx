import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Button } from "./button"
import { SectionHeader, sectionHeaderVariants } from "./section-header"

describe("SectionHeader", () => {
  it("maps the Demo flex geometry and spacing", () => {
    const classes = sectionHeaderVariants()

    expect(classes).toContain("flex")
    expect(classes).toContain("items-end")
    expect(classes).toContain("justify-between")
    expect(classes).toContain("gap-[var(--section-header-gap)]")
    expect(classes).toContain("mb-[var(--section-header-margin-bottom)]")
    expect(classes).toContain("font-sans")
    expect(classes).toContain("text-[var(--section-header-foreground)]")
  })

  it("renders the Demo title hierarchy, description, and action slot", () => {
    const { container } = render(
      <SectionHeader
        headingId="modules-title"
        title="一级主模块"
        description="主页侧边栏和此处保持一致，面向全局领域跳转。"
        actions={<Button variant="ghost">自定义主页</Button>}
      />,
    )

    const root = container.querySelector('[data-slot="section-header"]')
    const heading = screen.getByRole("heading", { level: 2, name: "一级主模块" })
    const description = screen.getByText("主页侧边栏和此处保持一致，面向全局领域跳转。")
    const action = screen.getByRole("button", { name: "自定义主页" })

    expect(root).not.toBeNull()
    expect(action.parentElement).toHaveAttribute("data-slot", "section-header-actions")
    expect(action.parentElement).toHaveClass(
      "contents",
      "[&>*]:max-w-none",
      "[&>*]:[flex-shrink:1]",
      "[&>*]:whitespace-normal",
    )
    expect(heading).toHaveAttribute("id", "modules-title")
    expect(heading).toHaveClass(
      "m-0",
      "text-[length:var(--section-header-title-font-size)]",
      "leading-[var(--section-header-title-line-height)]",
      "font-[var(--section-header-title-font-weight)]",
      "tracking-[var(--section-header-title-letter-spacing)]",
    )
    expect(description).toHaveClass(
      "mt-[var(--section-header-description-margin-top)]",
      "mb-0",
      "text-[length:var(--section-header-description-font-size)]",
      "text-[var(--section-header-description-foreground)]",
    )
  })

  it("keeps Demo visuals unchanged for hover and active", () => {
    const classes = sectionHeaderVariants({ active: true, disabled: false })

    expect(classes).toContain("opacity-100")
    expect(classes).toContain("hover:opacity-100")
    expect(classes).toContain("active:opacity-100")
  })

  it("supports controlled active, focus-visible, and disabled states", () => {
    const { container } = render(
      <SectionHeader active disabled tabIndex={0} title="不可用分区" />,
    )
    const root = container.querySelector('[data-slot="section-header"]')

    expect(root).toHaveAttribute("aria-disabled", "true")
    expect(root).toHaveAttribute("data-disabled", "true")
    expect(root).not.toHaveAttribute("data-active")
    expect(root).toHaveClass(
      "focus-visible:[outline:var(--section-header-focus-outline)]",
      "pointer-events-none",
      "opacity-[var(--section-header-disabled-opacity)]",
    )
  })

  it("keeps Demo geometry invariant at responsive breakpoints", () => {
    const classes = sectionHeaderVariants()

    expect(classes).not.toContain("max-[640px]")
    expect(classes).not.toContain("max-sm")
    expect(classes).not.toContain("flex-wrap")
  })
})
