import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { ActivityItem, activityMarkerVariants } from "./activity-item"

describe("ActivityItem", () => {
  it("renders the Demo list hierarchy and status tone", () => {
    const { container } = render(
      <ActivityItem
        tone="warning"
        title="2 个模型能力需要重新验证"
        meta="18 分钟前 · 模型集成"
      />,
    )
    const item = container.querySelector('[data-slot="activity-item"]')
    const marker = container.querySelector('[data-slot="activity-marker"]')

    expect(item).toHaveAttribute("data-tone", "warning")
    expect(item).toHaveTextContent("2 个模型能力需要重新验证")
    expect(item).toHaveTextContent("18 分钟前 · 模型集成")
    expect(item).toHaveClass(
      "grid-cols-[var(--activity-item-marker-column)_minmax(0,1fr)]",
      "gap-[var(--activity-item-gap)]",
      "last:border-b-0",
    )
    expect(marker).toHaveClass(
      "size-[var(--activity-marker-size)]",
      "[--activity-marker-background:var(--activity-marker-warning)]",
    )
  })

  it("preserves the three distinct Demo marker colors", () => {
    expect(activityMarkerVariants({ tone: "good" })).toContain(
      "[--activity-marker-background:var(--activity-marker-good)]",
    )
    expect(activityMarkerVariants({ tone: "warning" })).toContain(
      "[--activity-marker-background:var(--activity-marker-warning)]",
    )
    expect(activityMarkerVariants({ tone: "blue" })).toContain(
      "[--activity-marker-background:var(--activity-marker-blue)]",
    )
  })
})
