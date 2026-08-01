import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { i18n } from "../i18n";
import { ApplicationOverview, type ApplicationOverviewProps } from "./ApplicationOverview";

const api = vi.hoisted(() => ({
  listApplications: vi.fn(),
}));

vi.mock("../shared/api/generated/application-platform-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/application-platform-client")>(),
  list_applications: api.listApplications,
}));

const recentApplication = {
  id: "application-1",
  name: "Krea2 Portrait Generator",
  description: "Portrait generation",
  owner_user_id: "user-1",
  capability_definition_id: "text-to-image",
  visibility: "private",
  run_enabled: true,
  canvas_enabled: true,
  copy_enabled: true,
  preset_enabled: true,
  current_version_id: "application-version-12",
  created_at: "2026-08-01T01:00:00Z",
  updated_at: "2026-08-01T02:00:00Z",
  resource_version: 1,
} as const;

const permissions: ApplicationOverviewProps = {
  canManageApplications: true,
  canManageTemplates: true,
  canReadApplications: true,
  canReadCapabilities: true,
  canReadEngines: true,
  canReadWorkflows: true,
};

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  api.listApplications.mockReset();
  api.listApplications.mockResolvedValue({ total: 42, items: [recentApplication] });
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function RouteProbe() {
  const location = useLocation();
  return <div>{`${location.pathname}${location.search}`}</div>;
}

function renderOverview(overrides: Partial<ApplicationOverviewProps> = {}) {
  return render(providers(
    <MemoryRouter initialEntries={["/applications/overview"]}>
      <Routes>
        <Route path="/applications/overview" element={<ApplicationOverview {...permissions} {...overrides} />} />
        <Route path="/applications/apps/:applicationId?" element={<RouteProbe />} />
      </Routes>
    </MemoryRouter>,
  ));
}

describe("ApplicationOverview", () => {
  it("renders the Demo domain hierarchy with released application data", async () => {
    const { container } = renderOverview();

    expect(screen.getByRole("heading", { level: 1, name: "应用中心" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="domain-hero"]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新建应用" })).toBeInTheDocument();

    const cards = container.querySelectorAll('[data-slot="submodule-card"]');
    expect(cards).toHaveLength(5);
    expect(within(cards[0] as HTMLElement).getByText("应用列表")).toBeInTheDocument();
    expect(within(cards[1] as HTMLElement).getByText("应用模板")).toBeInTheDocument();
    expect(within(cards[2] as HTMLElement).getByText("工作流")).toBeInTheDocument();
    expect(within(cards[3] as HTMLElement).getByText("服务提供方能力")).toBeInTheDocument();
    expect(within(cards[4] as HTMLElement).getByText("执行引擎")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("42")).toBeInTheDocument());
    expect(api.listApplications).toHaveBeenCalledWith({ page_num: 0, page_size: 3 });
    expect(screen.getByText("Krea2 Portrait Generator")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="progress"]')).toHaveAttribute("aria-valuetext", "已发布");
  });

  it("filters cards and data queries with the existing permissions", () => {
    const { container } = renderOverview({
      canManageApplications: false,
      canManageTemplates: false,
      canReadApplications: false,
      canReadCapabilities: false,
      canReadWorkflows: false,
    });

    expect(screen.queryByRole("button", { name: "新建应用" })).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="submodule-card"]')).toHaveLength(1);
    expect(screen.getByRole("button", { name: /执行引擎/ })).toBeInTheDocument();
    expect(screen.getByText("当前账号无权查看应用")).toBeInTheDocument();
    expect(api.listApplications).not.toHaveBeenCalled();
  });

  it("opens the existing create flow and application detail routes", async () => {
    renderOverview();
    await screen.findByText("Krea2 Portrait Generator");

    fireEvent.click(screen.getByRole("button", { name: "新建应用" }));
    expect(screen.getByText("/applications/apps?create=1")).toBeInTheDocument();
  });
});
