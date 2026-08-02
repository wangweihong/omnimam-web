import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { ComfyUIWorkflow } from "../shared/api/generated/application-platform-client";
import { i18n } from "../i18n";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { ApplicationWorkflows } from "./ApplicationWorkflows";

const api = vi.hoisted(() => ({ listWorkflows: vi.fn() }));

vi.mock("../shared/api/generated/application-platform-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/application-platform-client")>(),
  list_comfyui_workflows: api.listWorkflows,
}));

const workflows: ComfyUIWorkflow[] = [{
  id: "workflow-image",
  name: "Image workflow",
  owner_user_id: "user-1",
  source_type: "visual_workflow",
  api_conversion_status: "ready",
  source_checksum: "sha256:workflow",
  created_at: "2026-08-01T01:00:00Z",
  updated_at: "2026-08-02T01:00:00Z",
  resource_version: 1,
}];

const permissions = { canRead: true, canManage: true, canValidate: true, canConvert: true, canTest: true };
const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  api.listWorkflows.mockReset();
  api.listWorkflows.mockResolvedValue({ total: 41, items: workflows });
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  return <ToastProvider><TooltipProvider>{children}</TooltipProvider></ToastProvider>;
}

function LocationProbe() {
  return <output data-testid="location-path">{useLocation().pathname}</output>;
}

function renderWorkflows() {
  return render(providers(
    <MemoryRouter initialEntries={["/applications/workflows"]}>
      <Routes>
        <Route path="/applications/workflows" element={<><ApplicationWorkflows permissions={permissions} /><LocationProbe /></>} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  ));
}

describe("ApplicationWorkflows list", () => {
  it("uses the shared table and preserves the workflow query and import permission", async () => {
    const { container } = renderWorkflows();
    const table = await screen.findByRole("table");
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));

    expect(container.querySelector('[data-slot="list-page"]')).toBeInTheDocument();
    expect(container.querySelector(".list-shell")).not.toBeInTheDocument();
    expect(api.listWorkflows).toHaveBeenCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: undefined,
      sort_field: "created_at",
      sort_order: "desc",
    });
    expect(within(table).getByText("序号")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "导入工作流" })).toBeInTheDocument();

    fireEvent.click(screen.getByText("Image workflow"));
    await waitFor(() => expect(screen.getByTestId("location-path")).toHaveTextContent("/applications/workflows/workflow-image"));
  });

  it("keeps the list inaccessible without read permission", () => {
    render(providers(
      <MemoryRouter initialEntries={["/applications/workflows"]}>
        <ApplicationWorkflows permissions={{ ...permissions, canRead: false }} />
      </MemoryRouter>,
    ));
    expect(screen.getByText("当前账号没有工作流读取权限")).toBeInTheDocument();
    expect(api.listWorkflows).not.toHaveBeenCalled();
  });
});
