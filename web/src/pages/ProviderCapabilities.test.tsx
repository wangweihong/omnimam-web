import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { ApplicationEngineType, ProviderCapability } from "../shared/api/generated/application-platform-client";
import { i18n } from "../i18n";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { ProviderCapabilities } from "./ProviderCapabilities";

const api = vi.hoisted(() => ({
  listCapabilities: vi.fn(),
  listEngineTypes: vi.fn(),
}));

vi.mock("../shared/api/generated/application-platform-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/application-platform-client")>(),
  list_provider_capabilities: api.listCapabilities,
  list_application_engine_types: api.listEngineTypes,
}));

const engineTypes: ApplicationEngineType[] = [{
  id: "comfyui",
  name: "ComfyUI",
  enabled: true,
  engine_adapter_id: "comfyui",
  operation_executors: {},
  capability_definitions: { "zh-CN": [], "en-US": [] },
}];

const capabilities: ProviderCapability[] = [{
  schema_version: "1",
  id: "capability-image",
  name: "Image Generation",
  kind: "catalog",
  origin: "directory",
  binding_policy: "manual",
  application_engine_type_id: "comfyui",
  revision: "r1",
  enabled: true,
  provider: {},
  sources: [],
  models: [],
  operations: [],
  variants: [],
  availability: "available",
  loaded_at: "2026-08-02T01:00:00Z",
}];

const previousLanguage = i18n.resolvedLanguage;
const originalScrollIntoView = Element.prototype.scrollIntoView;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
  Element.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  api.listCapabilities.mockReset();
  api.listCapabilities.mockResolvedValue({ total: 41, registry_status: "ready", items: capabilities });
  api.listEngineTypes.mockReset();
  api.listEngineTypes.mockResolvedValue({ total: engineTypes.length, items: engineTypes });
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
  return <output data-testid="location-path">{useLocation().pathname}</output>;
}

function renderCapabilities() {
  return render(providers(
    <MemoryRouter initialEntries={["/applications/provider-capabilities"]}>
      <Routes>
        <Route path="/applications/provider-capabilities" element={<><ProviderCapabilities /><LocationProbe /></>} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  ));
}

describe("ProviderCapabilities list", () => {
  it("uses the shared table while preserving filters, pagination, and row navigation", async () => {
    const { container } = renderCapabilities();
    const table = await screen.findByRole("table");
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));

    expect(container.querySelector('[data-slot="list-page"]')).toBeInTheDocument();
    expect(container.querySelector(".list-shell")).not.toBeInTheDocument();
    expect(api.listCapabilities).toHaveBeenCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: undefined,
      application_engine_type_id: undefined,
      availability: undefined,
    });
    expect(within(table).getByText("序号")).toBeInTheDocument();
    expect(within(table).getByText("1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "查看能力详情" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("combobox", { name: "引擎类型" }));
    fireEvent.click(await screen.findByRole("option", { name: "ComfyUI" }));
    await waitFor(() => expect(api.listCapabilities).toHaveBeenLastCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: undefined,
      application_engine_type_id: "comfyui",
      availability: undefined,
    }));

    fireEvent.click(within(table).getByText("Image Generation"));
    await waitFor(() => expect(screen.getByTestId("location-path")).toHaveTextContent("/applications/provider-capabilities/capability-image"));
  });

  it("renders the shared empty state", async () => {
    api.listCapabilities.mockResolvedValue({ total: 0, registry_status: "ready", items: [] });
    const { container } = renderCapabilities();
    await screen.findByRole("table");
    expect(await screen.findByText("暂无 Provider 能力")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="list-empty-state"]')).toBeInTheDocument();
  });
});
