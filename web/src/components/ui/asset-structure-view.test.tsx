import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AssetDetail } from "../../shared/api/generated/asset-library-client";
import enAssetLibrary from "../../i18n/locales/en-US/asset-library.json";
import zhAssetLibrary from "../../i18n/locales/zh-CN/asset-library.json";
import { AssetStructureView } from "./asset-structure-view";
import { TooltipProvider } from "./tooltip";

const api = vi.hoisted(() => ({
  getLineage: vi.fn(),
  listReferences: vi.fn(),
  listUsages: vi.fn(),
  getBlob: vi.fn(),
  getBackend: vi.fn(),
}));

vi.mock("../../shared/api/generated/asset-library-client", () => ({
  get_asset_lineage: api.getLineage,
  list_asset_references: api.listReferences,
  list_asset_usages: api.listUsages,
  get_asset_blob: api.getBlob,
  get_storage_backend: api.getBackend,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const detail: AssetDetail = {
  asset: {
    id: "asset-1",
    owner_user_id: "user-1",
    display_name: "hero.png",
    media_type: "image",
    size_bytes: 4096,
    source_type: "upload",
    status: "active",
    current_version_id: "version-1",
    thumbnail_status: "ready",
    labels: {},
    tags: [],
    label_sources: {},
    tag_sources: {},
    resource_version: 1,
    created_at: "2026-07-26T08:00:00Z",
    updated_at: "2026-07-26T08:00:00Z",
  },
  current_version: {
    id: "version-1",
    asset_id: "asset-1",
    owner_user_id: "user-1",
    version_no: 1,
    status: "ready",
    source_type: "upload",
    profile_version: "default-v1",
    expected_count: 1,
    completed_count: 1,
    failed_count: 0,
    resource_version: 1,
    created_at: "2026-07-26T08:00:00Z",
    updated_at: "2026-07-26T08:00:00Z",
  },
  versions: [],
  representations: [{
    id: "representation-1",
    asset_version_id: "version-1",
    representation_type: "original",
    profile: "source",
    profile_version: "1",
    blob_id: "blob-1",
    status: "ready",
    required: true,
    retry_count: 0,
    resource_version: 1,
    created_at: "2026-07-26T08:00:00Z",
    updated_at: "2026-07-26T08:00:00Z",
  }],
  collections: [],
  reference_summary: { reference_count: 0, sources: [] },
};

function renderStructure(props: Partial<React.ComponentProps<typeof AssetStructureView>> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <AssetStructureView
          detail={detail}
          canReadReferences={false}
          canReadRepresentations
          canReadStorage={false}
          {...props}
        />
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe("AssetStructureView", () => {
  it("localizes every storage backend type defined by the contract", () => {
    const backendTypes = ["local", "s3", "minio", "oss", "cos", "azure_blob"] as const;

    backendTypes.forEach((type) => {
      expect(zhAssetLibrary.storageBackendTypes[type]).toBeTruthy();
      expect(enAssetLibrary.storageBackendTypes[type]).toBeTruthy();
    });
    expect(zhAssetLibrary.storageBackendTypes.azure_blob).toBe("Azure Blob 存储");
  });

  it("does not call reference endpoints without asset.reference.read", () => {
    renderStructure();
    fireEvent.click(screen.getByRole("tab", { name: "Lineage" }));

    expect(screen.getByText("Asset reference read permission is required")).toBeInTheDocument();
    expect(api.getLineage).not.toHaveBeenCalled();
    expect(api.listReferences).not.toHaveBeenCalled();
    expect(api.listUsages).not.toHaveBeenCalled();
  });

  it("merges duplicate reference and usage sources into one readable node", async () => {
    api.listReferences.mockResolvedValue({
      total: 1,
      items: [{
        id: "reference-1",
        asset_id: detail.asset.id,
        asset_version_id: detail.current_version?.id,
        source_type: "application_run",
        source_id: "run-1",
        source_label: "images",
        version_policy: "pinned",
        created_at: "2026-07-28T14:07:40Z",
      }],
    });
    api.listUsages.mockResolvedValue({
      total: 1,
      items: [{
        source_type: "application_run",
        source_id: "run-1",
        source_label: "images",
        location: {},
      }],
    });
    const { container } = renderStructure({ canReadReferences: true });

    fireEvent.click(screen.getByRole("tab", { name: "References" }));

    expect(await screen.findByText("Application run")).toBeInTheDocument();
    expect(screen.getByText("Output field: images · Pinned version")).toBeInTheDocument();
    expect(container.querySelectorAll(".asset-structure-node-reference")).toHaveLength(1);
    expect(container.querySelectorAll(".asset-structure-node-usage")).toHaveLength(0);
  });

  it("shows the storage topology without exposing administrator details", () => {
    renderStructure();

    expect(screen.getByText("Storage information is restricted")).toBeInTheDocument();
    expect(screen.getByText("Storage backend information is restricted")).toBeInTheDocument();
    expect(api.getBlob).not.toHaveBeenCalled();
    expect(api.getBackend).not.toHaveBeenCalled();
  });

  it("renders graph connection handles for structure edges", () => {
    const { container } = renderStructure();

    expect(container.querySelectorAll(".react-flow__handle-left").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".react-flow__handle-right").length).toBeGreaterThan(0);
  });

  it("truncates long node names and exposes the complete value to hover and focus", () => {
    const longName = "a-very-long-blob-or-asset-name-that-must-not-expand-the-structure-node.png";
    const longNameDetail = { ...detail, asset: { ...detail.asset, display_name: longName } };
    const { container } = renderStructure({ detail: longNameDetail });
    const labels = container.querySelectorAll(".asset-structure-truncated");

    expect(labels.length).toBeGreaterThan(0);
    expect(Array.from(labels).some((label) => label.textContent === longName && label.getAttribute("tabindex") === "0")).toBe(true);
  });

  it("shows localized business fields without exposing UUID fields", () => {
    const { container } = renderStructure();

    fireEvent.click(screen.getAllByText("hero.png")[0]);

    expect(screen.getByText("Media type")).toBeInTheDocument();
    expect(screen.getByText("Source")).toBeInTheDocument();
    expect(screen.getByText("4.0 KB")).toBeInTheDocument();
    expect(container).not.toHaveTextContent("owner_user_id");
    expect(container).not.toHaveTextContent("user-1");
    expect(container).not.toHaveTextContent("asset-1");
  });
});
