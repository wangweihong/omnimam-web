import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "../components/ToastViewport";
import { WorkspaceHeaderProvider } from "../components/WorkspaceHeaderContext";
import { TooltipProvider } from "../components/ui/tooltip";
import { i18n } from "../i18n";
import { Canvases } from "./Canvases";
import { CanvasOverview } from "./CanvasOverview";

const api = vi.hoisted(() => ({
  listCanvasRuns: vi.fn(),
  listCanvases: vi.fn(),
}));

vi.mock("../shared/api/generated/workflow-canvas-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/workflow-canvas-client")>(),
  list_canvas_runs: api.listCanvasRuns,
  list_canvases: api.listCanvases,
}));

const recentCanvas = {
  canvas_id: "canvas-1",
  name: "Character Consistency Video",
  description: "Generate a consistent character sequence",
  visibility: "PRIVATE",
  draft_revision: 4,
  latest_version: 2,
  latest_published_version_id: "version-2",
  project_id: "project-1",
  namespace: "default",
  created_by: "user-1",
  created_at: "2026-08-01T01:00:00Z",
  updated_at: "2026-08-01T02:00:00Z",
} as const;

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  api.listCanvases.mockReset();
  api.listCanvasRuns.mockReset();
  api.listCanvases.mockResolvedValue({ total: 26, items: [recentCanvas] });
  api.listCanvasRuns.mockResolvedValue({ total: 7, items: [] });
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TooltipProvider>
          <WorkspaceHeaderProvider>{children}</WorkspaceHeaderProvider>
        </TooltipProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

function renderOverview(canReadRuns = true) {
  return render(providers(
    <MemoryRouter initialEntries={["/canvases/overview"]}>
      <Routes>
        <Route path="/canvases/overview" element={<CanvasOverview canCreate canRead canReadRuns={canReadRuns} />} />
        <Route path="/canvases" element={<div>画布列表路由</div>} />
        <Route path="/canvases/:canvasId" element={<div>画布编辑器路由</div>} />
      </Routes>
    </MemoryRouter>,
  ));
}

describe("CanvasOverview", () => {
  it("renders the Demo domain hierarchy with released canvas data", async () => {
    const { container } = renderOverview();

    expect(screen.getByRole("heading", { level: 1, name: "创作画布" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="domain-hero"]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新建画布" })).toBeInTheDocument();

    const cards = container.querySelectorAll('[data-slot="submodule-card"]');
    expect(cards).toHaveLength(1);
    expect(within(cards[0] as HTMLElement).getByText("我的画布")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("26")).toBeInTheDocument());
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Character Consistency Video")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="progress"]')).toHaveAttribute("aria-valuetext", "v2");
  });

  it("does not query run summaries without workflow.run.read", async () => {
    renderOverview(false);

    await waitFor(() => expect(api.listCanvases).toHaveBeenCalledTimes(1));
    expect(api.listCanvasRuns).not.toHaveBeenCalled();
  });

  it("opens existing canvas routes from overview content", async () => {
    renderOverview();
    await screen.findByText("Character Consistency Video");

    fireEvent.click(screen.getByRole("button", { name: /Character Consistency Video/ }));

    expect(screen.getByText("画布编辑器路由")).toBeInTheDocument();
  });
});

describe("Canvases create entry", () => {
  it("opens the existing create dialog from the overview query parameter", async () => {
    render(providers(
      <MemoryRouter initialEntries={["/canvases?create=1"]}>
        <Routes>
          <Route path="/canvases" element={<Canvases permissions={{ canRead: true, canCreate: true, canDelete: false }} />} />
        </Routes>
      </MemoryRouter>,
    ));

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "新建画布" })).toBeInTheDocument();
  });
});
