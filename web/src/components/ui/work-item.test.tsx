import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { WorkItem, workItemThumbnailVariants, workItemVariants } from "./work-item"

const requiredProps = {
  meta: "画布 · 8 分钟前编辑",
  thumbnail: "CV",
  title: "角色一致性视频工作流",
  trailing: <span>72%</span>,
}

describe("WorkItem", () => {
  it("maps the Demo desktop and responsive grid, spacing, border, and motion", () => {
    const classes = workItemVariants()

    expect(classes).toContain(
      "grid-cols-[var(--work-item-thumbnail-column)_minmax(0,1fr)_auto]",
    )
    expect(classes).toContain("gap-[var(--work-item-gap)]")
    expect(classes).toContain("px-[var(--work-item-padding-inline)]")
    expect(classes).toContain("py-[var(--work-item-padding-block)]")
    expect(classes).toContain("border-[var(--work-item-border)]")
    expect(classes).toContain("[transition:var(--work-item-transition)]")
    expect(classes).toContain(
      "max-[640px]:grid-cols-[var(--work-item-thumbnail-column-mobile)_minmax(0,1fr)]",
    )
  })

  it("preserves each distinct Demo thumbnail tone and exact geometry", () => {
    const thumbnailClasses = workItemThumbnailVariants({ tone: "blue" })

    expect(thumbnailClasses).toContain("size-[var(--work-item-thumbnail-size)]")
    expect(thumbnailClasses).toContain("rounded-[var(--work-item-thumbnail-radius)]")
    expect(thumbnailClasses).toContain(
      "text-[length:var(--work-item-thumbnail-font-size)]",
    )
    expect(thumbnailClasses).toContain(
      "[background:var(--work-item-thumbnail-gradient),var(--work-item-thumbnail-background)]",
    )
    expect(thumbnailClasses).toContain(
      "[--work-item-thumbnail-background:var(--work-item-thumbnail-blue)]",
    )
    expect(workItemThumbnailVariants({ tone: "purple" })).toContain(
      "[--work-item-thumbnail-background:var(--work-item-thumbnail-purple)]",
    )
    expect(workItemThumbnailVariants({ tone: "green" })).toContain(
      "[--work-item-thumbnail-background:var(--work-item-thumbnail-green)]",
    )
    expect(workItemThumbnailVariants({ tone: "orange" })).toContain(
      "[--work-item-thumbnail-background:var(--work-item-thumbnail-orange)]",
    )
    expect(workItemThumbnailVariants({ tone: "lavender" })).toContain(
      "[--work-item-thumbnail-background:var(--work-item-thumbnail-lavender)]",
    )
  })

  it("renders the complete WorkItem hierarchy while leaving Progress as a trailing slot", () => {
    render(<WorkItem {...requiredProps} tone="blue" />)

    const item = screen.getByRole("button", { name: /角色一致性视频工作流/ })

    expect(item).toHaveAttribute("type", "button")
    expect(item).toHaveAttribute("data-slot", "work-item")
    expect(item).toHaveAttribute("data-tone", "blue")
    expect(item.querySelector('[data-slot="work-item-thumbnail"]')).toHaveTextContent("CV")
    expect(item.querySelector('[data-slot="work-item-title"]')).toHaveTextContent(
      requiredProps.title,
    )
    expect(item.querySelector('[data-slot="work-item-meta"]')).toHaveTextContent(
      requiredProps.meta,
    )
    expect(item.querySelector('[data-slot="work-item-trailing"]')).toHaveTextContent("72%")
    expect(item.querySelector('[data-slot="work-item-trailing"]')).toHaveClass(
      "max-[640px]:col-start-2",
      "max-[640px]:row-start-2",
    )
  })

  it("maps hover-equivalent active state and lets disabled dominate", () => {
    const classes = workItemVariants()
    const activeClasses = workItemVariants({ active: true, disabled: false })
    const disabledClasses = workItemVariants({ active: true, disabled: true })

    expect(classes).toContain("hover:bg-[var(--work-item-hover-background)]")
    expect(classes).toContain("active:bg-[var(--work-item-hover-background)]")
    expect(activeClasses).toContain("bg-[var(--work-item-hover-background)]")
    expect(disabledClasses.split(/\s+/)).not.toContain(
      "bg-[var(--work-item-hover-background)]",
    )

    const { container } = render(<WorkItem {...requiredProps} active disabled />)
    const item = container.querySelector('[data-slot="work-item"]')

    expect(item).toBeDisabled()
    expect(item).not.toHaveAttribute("data-active")
    expect(item).toHaveClass(
      "disabled:pointer-events-none",
      "disabled:opacity-[var(--work-item-disabled-opacity)]",
    )
  })

  it("provides a focus-visible state without changing the Demo responsive breakpoint", () => {
    const classes = workItemVariants()

    expect(classes).toContain("focus-visible:[outline:var(--work-item-focus-outline)]")
    expect(classes).toContain("max-[640px]:grid-cols-[var(--work-item-thumbnail-column-mobile)_minmax(0,1fr)]")
    expect(classes).not.toContain("max-sm")
  })
})
