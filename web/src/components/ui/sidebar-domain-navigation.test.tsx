import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { Archive, Images, LayoutDashboard, PanelsTopLeft } from "lucide-react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SidebarDomainNavigation, type SidebarDomain } from "./sidebar-domain-navigation"

afterEach(cleanup)

const domains: SidebarDomain[] = [
  {
    id: "assets",
    basePath: "/assets",
    path: "/assets",
    label: "素材管理",
    description: "统一管理图片、视频、音频、文档及其衍生表示",
    icon: Archive,
    submodules: [
      { path: "/assets", label: "领域概览", description: "查看领域摘要与最近素材", icon: LayoutDashboard },
      { path: "/assets/library", label: "全部素材", description: "浏览、筛选和预览全部素材", icon: Images },
    ],
  },
  {
    id: "canvases",
    basePath: "/canvases",
    path: "/canvases/overview",
    label: "创作画布",
    description: "在业务能力节点上组织生成与处理",
    icon: PanelsTopLeft,
    submodules: [
      { path: "/canvases/overview", label: "领域概览", description: "查看画布摘要", icon: LayoutDashboard },
      { path: "/canvases", label: "我的画布", description: "浏览全部画布", icon: PanelsTopLeft },
    ],
  },
]

function renderNavigation({ activeDomain, initialEntry = "/dashboard", onNavigate = vi.fn() }: {
  activeDomain?: SidebarDomain
  initialEntry?: string
  onNavigate?: () => void
} = {}) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <SidebarDomainNavigation
        domains={domains}
        activeDomain={activeDomain}
        collapsed={false}
        homeSectionLabel="一级主模块"
        domainSectionLabel="领域导航"
        crossDomainSectionLabel="跨领域快捷入口"
        navigationLabel="主导航"
        onNavigate={onNavigate}
      />
    </MemoryRouter>,
  )
}

describe("SidebarDomainNavigation", () => {
  it("renders only first-level domain links and explanations on home", () => {
    renderNavigation()

    expect(screen.getByText("一级主模块")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /素材管理/ })).toHaveAttribute("href", "/assets")
    expect(screen.getByRole("link", { name: /创作画布/ })).toHaveAttribute("href", "/canvases/overview")
    expect(screen.getByText("统一管理图片、视频、音频、文档及其衍生表示")).toBeInTheDocument()
    expect(screen.queryByText("全部素材")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "素材管理" })).not.toBeInTheDocument()
  })

  it("renders current-domain submodules and cross-domain shortcuts", () => {
    const onNavigate = vi.fn()
    renderNavigation({ activeDomain: domains[0], initialEntry: "/assets/library/asset-1", onNavigate })

    expect(screen.getByText("领域导航")).toBeInTheDocument()
    expect(screen.getByText("跨领域快捷入口")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /全部素材/ })).toHaveAttribute("data-active", "true")
    expect(screen.getByRole("link", { name: /领域概览/ })).not.toHaveAttribute("data-active")
    expect(screen.queryByRole("link", { name: /素材管理/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("link", { name: /创作画布/ }))
    expect(onNavigate).toHaveBeenCalledTimes(1)
  })
})
