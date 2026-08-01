import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DashboardHero } from "./dashboard-hero";

afterEach(cleanup);

const actions = [
  { label: "新建创作画布", onClick: vi.fn() },
  { label: "浏览素材库", onClick: vi.fn(), variant: "secondary" as const },
  { label: "管理模型能力", onClick: vi.fn(), variant: "secondary" as const },
];

const stats = [
  { label: "Assets", value: "12,846", detail: "今日新增 128" },
  { label: "Running", value: "18", detail: "6 个 GPU 任务" },
  { label: "Models", value: "37", detail: "33 个可用" },
  { label: "Storage", value: "68%", detail: "8.2 TB / 12 TB" },
];

describe("DashboardHero", () => {
  it("renders the complete Demo hierarchy", () => {
    const { container } = render(
      <DashboardHero
        actions={actions}
        description="主页负责全局总览与快捷启动。"
        eyebrow="● OMNIMAM STUDIO · 本地运行正常"
        stats={stats}
        title="从素材出发，组织你的全部创作能力。"
      />,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("从素材出发，组织你的全部创作能力。");
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(container.querySelectorAll('[data-slot="dashboard-hero-stat"]')).toHaveLength(4);
    expect(screen.getByText("12,846")).toBeInTheDocument();
    expect(screen.getByText("8.2 TB / 12 TB")).toBeInTheDocument();
  });

  it("keeps quick actions interactive", () => {
    render(
      <DashboardHero
        actions={actions}
        description="主页负责全局总览与快捷启动。"
        eyebrow="● OMNIMAM STUDIO · 本地运行正常"
        stats={stats}
        title="从素材出发，组织你的全部创作能力。"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "新建创作画布" }));
    expect(actions[0].onClick).toHaveBeenCalledOnce();
  });
});
