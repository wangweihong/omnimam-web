import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Application, ApplicationEngineType, ApplicationTemplate, EngineInstanceSummary } from "../shared/api/generated/application-platform-client";
import { i18n } from "../i18n";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { ApplicationEngines, ApplicationPlatform } from "./ApplicationPlatform";

const api = vi.hoisted(() => ({
  listApplications: vi.fn(),
  listApplicationTemplates: vi.fn(),
  listApplicationEngineTypes: vi.fn(),
  listEngineInstances: vi.fn(),
}));

vi.mock("../shared/api/generated/application-platform-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/application-platform-client")>(),
  list_applications: api.listApplications,
  list_application_templates: api.listApplicationTemplates,
  list_application_engine_types: api.listApplicationEngineTypes,
  list_engine_instances: api.listEngineInstances,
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

const engineTypes: ApplicationEngineType[] = [{
  id: "comfyui",
  name: "ComfyUI",
  enabled: true,
  engine_adapter_id: "comfyui",
  operation_executors: {},
  capability_definitions: { "zh-CN": [], "en-US": [] },
}];

const engines: EngineInstanceSummary[] = [{
  id: "engine-comfy",
  name: "Comfy Production",
  description: "Production engine",
  application_engine_type_id: "comfyui",
  base_url: "https://comfy.example.test",
  enabled: true,
  health_status: "online",
  unhealthy_reason: "",
  object_info_available: true,
  object_info_refreshed_at: "2026-08-01T01:00:00Z",
  object_info_stale: false,
  region: "cn-east-1",
}];

const templates: ApplicationTemplate[] = [{
  id: "template-image",
  name: "Image Template",
  description: "Image template",
  capability_definition_id: "image.text_to_image",
  capability_source_type: "provider_capability",
  current_version_id: "template-version-1",
  created_at: "2026-08-01T01:00:00Z",
  updated_at: "2026-08-02T01:00:00Z",
  resource_version: 1,
}];

const previousLanguage = i18n.resolvedLanguage;
const originalScrollIntoView = Element.prototype.scrollIntoView;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  api.listApplications.mockReset();
  api.listApplications.mockResolvedValue({ total: 102, items: applications });
  api.listApplicationTemplates.mockReset();
  api.listApplicationTemplates.mockResolvedValue({ total: 41, items: templates });
  api.listApplicationEngineTypes.mockReset();
  api.listApplicationEngineTypes.mockResolvedValue({ total: engineTypes.length, items: engineTypes });
  api.listEngineInstances.mockReset();
  api.listEngineInstances.mockResolvedValue({ total: 41, items: engines });
});

afterEach(cleanup);

afterAll(async () => {
  Element.prototype.scrollIntoView = originalScrollIntoView;
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  return <ToastProvider><TooltipProvider>{children}</TooltipProvider></ToastProvider>;
}

function LocationProbe() {
  const location = useLocation();
  return <><output data-testid="location-search">{location.search}</output><output data-testid="location-path">{location.pathname}</output></>;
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

function renderEngines(canManageEngines = true, initialEntry = "/applications/engines") {
  return render(providers(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/applications/engines" element={<><ApplicationEngines canManageEngines={canManageEngines} /><LocationProbe /></>} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  ));
}

function renderTemplates(initialEntry = "/applications/templates") {
  return render(providers(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/applications/templates" element={<><ApplicationPlatform viewMode="templates" /><LocationProbe /></>} />
        <Route path="*" element={<LocationProbe />} />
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

describe("ApplicationPlatform engine list", () => {
  it("uses the standard table, preserves filters and resets page-local sequence", async () => {
    renderEngines();

    const table = await screen.findByRole("table", { name: "引擎列表" });
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));
    expect(api.listEngineInstances).toHaveBeenCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: undefined,
      application_engine_type_id: undefined,
      health_status: undefined,
    });
    expect(within(table).getByText("序号")).toBeInTheDocument();
    expect(within(table).getByText("1")).toBeInTheDocument();
    expect(within(table).getByText("Comfy Production")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "同步目录" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "输入页码" })).toHaveValue(1);
    expect(screen.getByRole("button", { name: "新建引擎" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "下一页" }));
    await waitFor(() => expect(api.listEngineInstances).toHaveBeenLastCalledWith({
      page_num: 1,
      page_size: 20,
      keyword: undefined,
      application_engine_type_id: undefined,
      health_status: undefined,
    }));

    fireEvent.click(screen.getByRole("combobox", { name: "类型" }));
    fireEvent.click(await screen.findByRole("option", { name: "ComfyUI" }));
    await waitFor(() => expect(api.listEngineInstances).toHaveBeenLastCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: undefined,
      application_engine_type_id: "comfyui",
      health_status: undefined,
    }));

    fireEvent.click(screen.getByRole("combobox", { name: "健康" }));
    fireEvent.click(await screen.findByRole("option", { name: "在线" }));
    await waitFor(() => expect(api.listEngineInstances).toHaveBeenLastCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: undefined,
      application_engine_type_id: "comfyui",
      health_status: "online",
    }));
  });

  it("keeps loading and empty states inside the shared table", async () => {
    let resolveList: ((value: { total: number; items: EngineInstanceSummary[] }) => void) | undefined;
    api.listEngineInstances.mockImplementation(() => new Promise((resolve) => { resolveList = resolve; }));
    const { container } = renderEngines(false);
    const table = await screen.findByRole("table", { name: "引擎列表" });
    expect(table).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector('[data-slot="list-skeleton"]')).toBeInTheDocument();

    await act(async () => resolveList?.({ total: 0, items: [] }));
    expect(await screen.findByText("暂无引擎")).toBeInTheDocument();
    expect(table).toHaveAttribute("aria-busy", "false");
    expect(screen.queryByRole("button", { name: "新建引擎" })).not.toBeInTheDocument();
  });

  it("renders a table error state and keeps management actions permission-gated", async () => {
    const requestError = new Error("engine request failed");
    api.listEngineInstances.mockRejectedValue(requestError);
    const firstRender = renderEngines(false);

    expect(await screen.findByText("无法加载引擎实例")).toBeInTheDocument();
    expect(screen.getByText("engine request failed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "新建引擎" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "更多操作" })).not.toBeInTheDocument();

    firstRender.unmount();
    api.listEngineInstances.mockResolvedValue({ total: 1, items: engines });
    renderEngines(true);
    await screen.findByText("Comfy Production");
    expect(screen.getByRole("button", { name: "新建引擎" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "更多操作" })).toBeInTheDocument();
  });

  it("navigates to the engine detail from a row", async () => {
    renderEngines(false);
    const row = (await screen.findByText("Comfy Production")).closest<HTMLElement>('[role="row"]');
    expect(row).not.toBeNull();
    fireEvent.click(row!);
    await waitFor(() => expect(screen.getByTestId("location-path")).toHaveTextContent("/applications/engines/engine-comfy"));
  });
});

describe("ApplicationPlatform template list", () => {
  it("uses the standard table while preserving template queries and navigation", async () => {
    const { container } = renderTemplates();
    const table = await screen.findByRole("table", { name: "模板列表" });
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));

    expect(container.querySelector('[data-slot="list-page"]')).toBeInTheDocument();
    expect(container.querySelector(".list-shell")).not.toBeInTheDocument();
    expect(api.listApplicationTemplates).toHaveBeenCalledWith({ page_num: 0, page_size: 20, keyword: undefined });
    expect(within(table).getByText("序号")).toBeInTheDocument();
    expect(within(table).getByText("Image Template")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新建模板" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "查看模板" })).toBeInTheDocument();

    fireEvent.click(screen.getByText("Image Template"));
    await waitFor(() => expect(screen.getByTestId("location-path")).toHaveTextContent("/applications/templates/template-image"));
  });

  it("renders the shared template empty state", async () => {
    api.listApplicationTemplates.mockResolvedValue({ total: 0, items: [] });
    const { container } = renderTemplates();
    await screen.findByRole("table", { name: "模板列表" });
    expect(await screen.findByText("暂无模板")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="list-empty-state"]')).toBeInTheDocument();
  });
});
