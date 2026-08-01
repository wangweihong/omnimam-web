import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { i18n } from "../i18n";
import type { AssetPermissions } from "./Assets";
import { AssetOverview } from "./AssetOverview";

const api = vi.hoisted(() => ({
  listAssets: vi.fn(),
}));

vi.mock("../shared/api/generated/asset-library-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/asset-library-client")>(),
  list_assets: api.listAssets,
}));

const permissions: AssetPermissions = {
  canCreate: true,
  canUpload: true,
  canUpdate: true,
  canDelete: true,
  canManageLabels: true,
  canReadArtifacts: true,
  canRegisterArtifacts: true,
  canDeleteArtifacts: true,
  canReadCollections: true,
  canManageCollections: true,
  canReadRepresentations: true,
  canReadContent: true,
  canReadReferences: true,
  canReadStorage: false,
};

const queryResolution = { requested_mode: "filters_only", applied_mode: "filters_only" } as const;
const recentAsset = {
  id: "asset-1",
  owner_user_id: "user-1",
  display_name: "Summer Portraits",
  media_type: "image",
  size_bytes: 2048,
  source_type: "upload",
  status: "active",
  current_version_id: "version-1",
  current_version: {
    id: "version-1",
    asset_id: "asset-1",
    version_no: 1,
    status: "ready",
    source_type: "upload",
  },
  thumbnail_status: "ready",
  labels: {},
  tags: [],
  label_sources: {},
  tag_sources: {},
  resource_version: 1,
  created_at: "2026-08-01T01:00:00Z",
  updated_at: "2026-08-01T02:00:00Z",
} as const;

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  api.listAssets.mockReset();
  api.listAssets.mockResolvedValue({ total: 12846, items: [recentAsset], query_resolution: queryResolution });
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function renderOverview(overrides: Partial<AssetPermissions> = {}, canReadAssets = true) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/assets"]}>
        <Routes>
          <Route path="/assets" element={<AssetOverview canReadAssets={canReadAssets} permissions={{ ...permissions, ...overrides }} />} />
          <Route path="/assets/library/:assetId?" element={<div>素材浏览路由</div>} />
          <Route path="/assets/collections" element={<div>素材集合路由</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AssetOverview", () => {
  it("renders the released routes in the Demo domain overview hierarchy", async () => {
    const { container } = renderOverview();

    expect(screen.getByRole("heading", { level: 1, name: "素材库" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="domain-hero"]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "上传素材" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "新建集合" })).toBeInTheDocument();

    const cards = container.querySelectorAll('[data-slot="submodule-card"]');
    expect(cards).toHaveLength(4);
    expect(within(cards[0] as HTMLElement).getByText("资产浏览")).toBeInTheDocument();
    expect(within(cards[1] as HTMLElement).getByText("素材集合")).toBeInTheDocument();
    expect(within(cards[2] as HTMLElement).getByText("任务制品")).toBeInTheDocument();
    expect(within(cards[3] as HTMLElement).getByText("回收站")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("12,846")).toBeInTheDocument());
    expect(api.listAssets).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Summer Portraits")).toBeInTheDocument();
    expect(container.querySelector('[data-slot="progress"]')).toHaveAttribute("aria-valuetext", "就绪");
  });

  it("filters submodule and hero actions with the existing permissions", () => {
    const { container } = renderOverview({
      canUpload: false,
      canDelete: false,
      canManageCollections: false,
      canReadArtifacts: false,
      canReadCollections: false,
    });

    expect(screen.queryByRole("button", { name: "上传素材" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "新建集合" })).not.toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="submodule-card"]')).toHaveLength(1);
    expect(screen.getByRole("button", { name: /资产浏览/ })).toBeInTheDocument();
  });

  it("opens the existing asset route from the overview", () => {
    renderOverview();

    fireEvent.click(screen.getByRole("button", { name: /资产浏览/ }));

    expect(screen.getByText("素材浏览路由")).toBeInTheDocument();
  });
});
