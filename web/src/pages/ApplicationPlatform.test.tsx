import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Application } from "../shared/api/generated/application-platform-client";
import { i18n } from "../i18n";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { ApplicationPlatform } from "./ApplicationPlatform";

const api = vi.hoisted(() => ({
  listApplications: vi.fn(),
}));

vi.mock("../shared/api/generated/application-platform-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/application-platform-client")>(),
  list_applications: api.listApplications,
}));

const applications: Application[] = [
  {
    id: "application-zeta",
    name: "Zeta App",
    owner_user_id: "user-1",
    capability_definition_id: "video.text_to_video",
    visibility: "private",
    run_enabled: true,
    canvas_enabled: true,
    copy_enabled: false,
    preset_enabled: false,
    current_version_id: "version-zeta",
    created_at: "2026-08-01T01:00:00Z",
    updated_at: "2026-08-01T02:00:00Z",
    resource_version: 1,
  },
  {
    id: "application-alpha",
    name: "Alpha App",
    owner_user_id: "user-1",
    capability_definition_id: "image.text_to_image",
    visibility: "global",
    run_enabled: false,
    canvas_enabled: true,
    copy_enabled: true,
    preset_enabled: false,
    current_version_id: null,
    created_at: "2026-08-01T03:00:00Z",
    updated_at: "2026-08-01T04:00:00Z",
    resource_version: 1,
  },
];

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  api.listApplications.mockReset();
  api.listApplications.mockResolvedValue({ total: 102, items: applications });
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  return <ToastProvider><TooltipProvider>{children}</TooltipProvider></ToastProvider>;
}

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location-search">{location.search}</output>;
}

function renderApplications(initialEntry = "/applications/apps") {
  return render(providers(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/applications/apps" element={<><ApplicationPlatform viewMode="applications" /><LocationProbe /></>} />
      </Routes>
    </MemoryRouter>,
  ));
}

describe("ApplicationPlatform application list", () => {
  it("uses the standard list system with 0-based URL pagination and local sorting", async () => {
    const { container } = renderApplications("/applications/apps?page_num=2&page_size=50&keyword=portrait&visibility=private&run_enabled=true");

    const table = await screen.findByRole("table", { name: "应用列表" });
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));
    expect(container.querySelector('[data-slot="list-result-summary"]')).not.toBeInTheDocument();
    expect(api.listApplications).toHaveBeenCalledWith({
      page_num: 2,
      page_size: 50,
      keyword: "portrait",
      visibility: "private",
      run_enabled: true,
    });
    expect(within(table).getByText("序号")).toBeInTheDocument();
    expect(within(table).queryByRole("checkbox")).not.toBeInTheDocument();
    expect(within(table).getByText("1")).toBeInTheDocument();
    expect(within(table).getByText("2")).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "输入页码" })).toHaveValue(3);
    expect(screen.getByRole("button", { name: "新建应用" })).toBeInTheDocument();
    expect(screen.queryByTestId("batch-action-bar")).not.toBeInTheDocument();

    const sortButton = screen.getByRole("button", { name: "按 应用 升序 排序" });
    await act(async () => sortButton.click());
    await waitFor(() => expect(screen.getByTestId("location-search")).toHaveTextContent("sort=name"));
    expect(screen.getByTestId("location-search")).toHaveTextContent("direction=asc");
    const alphaRow = screen.getByText("Alpha App").closest<HTMLElement>('[role="row"]');
    expect(alphaRow).not.toBeNull();
    expect(within(alphaRow!).getByText("1")).toBeInTheDocument();
  });

  it("renders loading and empty states in the standard table", async () => {
    let resolveList: ((value: { total: number; items: Application[] }) => void) | undefined;
    api.listApplications.mockImplementation(() => new Promise((resolve) => { resolveList = resolve; }));
    const { container } = renderApplications();

    const table = await screen.findByRole("table", { name: "应用列表" });
    expect(table).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector('[data-slot="list-skeleton"]')).toBeInTheDocument();

    await act(async () => resolveList?.({ total: 0, items: [] }));
    expect(await screen.findByText("暂无应用")).toBeInTheDocument();
    expect(table).toHaveAttribute("aria-busy", "false");
  });
});
