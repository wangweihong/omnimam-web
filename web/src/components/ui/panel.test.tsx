import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Panel, PanelHeader, PanelMeta, PanelTitle, panelVariants } from "./panel"

describe("Panel", () => {
  it("maps the Demo surface, geometry, blur, and overflow", () => {
    const classes = panelVariants()

    expect(classes).toContain("overflow-hidden")
    expect(classes).toContain("rounded-[var(--panel-radius)]")
    expect(classes).toContain("border-[var(--panel-border)]")
    expect(classes).toContain("bg-[var(--panel-background)]")
    expect(classes).toContain("p-0")
    expect(classes).toContain("[box-shadow:var(--shadow-panel-component)]")
    expect(classes).toContain("backdrop-blur-[var(--panel-backdrop-blur)]")
  })

  it("keeps Demo visuals unchanged for hover and active", () => {
    const classes = panelVariants({ active: true })

    expect(classes).toContain("hover:border-[var(--panel-border)]")
    expect(classes).toContain("hover:bg-[var(--panel-background)]")
    expect(classes).toContain("hover:[box-shadow:var(--shadow-panel-component)]")
    expect(classes).toContain("active:border-[var(--panel-border)]")
    expect(classes).toContain("active:bg-[var(--panel-background)]")
    expect(classes).toContain("active:[box-shadow:var(--shadow-panel-component)]")
  })

  it("renders the Demo panel header title and metadata hierarchy", () => {
    const { container } = render(
      <Panel>
        <PanelHeader>
          <div>
            <PanelTitle>继续工作</PanelTitle>
            <PanelMeta>最近访问的画布、应用与素材集合</PanelMeta>
          </div>
          <PanelMeta>实时</PanelMeta>
        </PanelHeader>
      </Panel>,
    )

    expect(screen.getByRole("heading", { level: 3, name: "继续工作" })).toHaveAttribute(
      "data-slot",
      "panel-title",
    )
    expect(container.querySelector('[data-slot="panel-header"]')).toHaveClass(
      "gap-[var(--panel-header-gap)]",
      "px-[var(--panel-header-padding-inline)]",
      "py-[var(--panel-header-padding-block)]",
    )
    expect(screen.getByText("实时")).toHaveAttribute("data-slot", "panel-meta")
  })

  it("supports semantic elements, controlled active state, focus-visible, and disabled", () => {
    render(
      <Panel as="section" active disabled tabIndex={0}>
        Unavailable panel
      </Panel>,
    )

    const panel = screen.getByText("Unavailable panel")

    expect(panel.tagName).toBe("SECTION")
    expect(panel).toHaveAttribute("data-slot", "panel")
    expect(panel).toHaveAttribute("data-active", "true")
    expect(panel).toHaveAttribute("data-disabled", "true")
    expect(panel).toHaveAttribute("aria-disabled", "true")
    expect(panel).toHaveClass(
      "focus-visible:[outline:var(--panel-focus-outline)]",
      "pointer-events-none",
      "opacity-[var(--panel-disabled-opacity)]",
    )
  })

  it("keeps Panel geometry invariant at responsive breakpoints", () => {
    const classes = panelVariants()

    expect(classes).not.toContain("min-[921px]")
    expect(classes).not.toContain("max-sm")
  })
})
