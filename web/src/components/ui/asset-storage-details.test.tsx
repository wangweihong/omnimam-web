import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AssetRepresentation } from "../../shared/api/generated/asset-library-client";
import { AssetStorageDetails } from "./asset-storage-details";
import { TooltipProvider } from "./tooltip";

const api = vi.hoisted(() => ({
  getRepresentation: vi.fn(),
  getBlob: vi.fn(),
  getBackend: vi.fn()
}));

vi.mock("../../shared/api/generated/asset-library-client", () => ({
  get_asset_representation: api.getRepresentation,
  get_asset_blob: api.getBlob,
  get_storage_backend: api.getBackend
}));

const representation: AssetRepresentation = {
  id: "representation-1",
  asset_version_id: "version-1",
  representation_type: "original",
  profile: "source",
  profile_version: "1",
  blob_id: "blob-1",
  mime_type: "image/png",
  metadata: { width: 1920 },
  status: "ready",
  required: true,
  retry_count: 0,
  resource_version: 1,
  created_at: "2026-07-23T08:00:00Z",
  updated_at: "2026-07-23T08:00:00Z"
};

function renderDetails(canReadRepresentation: boolean, canReadStorage: boolean) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><TooltipProvider><AssetStorageDetails index={0} representation={representation} canReadRepresentation={canReadRepresentation} canReadStorage={canReadStorage} /></TooltipProvider></QueryClientProvider>);
}

describe("AssetStorageDetails", () => {
  beforeEach(() => {
    cleanup();
    api.getRepresentation.mockReset().mockResolvedValue(representation);
    api.getBlob.mockReset().mockResolvedValue({
      id: "blob-1",
      name: "original.png",
      description: "",
      extend: {},
      storage_backend_id: "backend-1",
      object_key: "assets/original.png",
      sha256: "abc123",
      size_bytes: 2048,
      mime_type: "image/png",
      status: "available",
      resource_version: 1,
      created_at: "2026-07-23T08:00:00Z",
      updated_at: "2026-07-23T08:00:00Z"
    });
    api.getBackend.mockReset().mockResolvedValue({
      id: "backend-1",
      name: "Local storage",
      description: "",
      extend: {},
      type: "local",
      root: "/var/lib/omnimam",
      config: { directory_mode: "0750" },
      enabled: true,
      readonly: false,
      quota: 0,
      resource_version: 1,
      created_at: "2026-07-23T08:00:00Z",
      updated_at: "2026-07-23T08:00:00Z"
    });
  });

  it("keeps the inspection action hidden without representation or storage permission", () => {
    renderDetails(false, false);

    expect(screen.getByText("representation-1")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(api.getRepresentation).not.toHaveBeenCalled();
  });

  it("loads only representation details for a non-admin reader", async () => {
    renderDetails(true, false);
    fireEvent.click(screen.getByRole("button"));

    await waitFor(() => expect(api.getRepresentation).toHaveBeenCalledWith({ representation_id: "representation-1" }));
    expect(await screen.findByText("version-1")).toBeInTheDocument();
    expect(api.getBlob).not.toHaveBeenCalled();
    expect(screen.queryByText("assets/original.png")).not.toBeInTheDocument();
  });

  it("loads the Blob and StorageBackend chain for an administrator", async () => {
    renderDetails(true, true);
    fireEvent.click(screen.getByRole("button"));

    expect(await screen.findByText("assets/original.png")).toBeInTheDocument();
    expect(await screen.findByText("/var/lib/omnimam")).toBeInTheDocument();
    expect(screen.getByText(/directory_mode/)).toBeInTheDocument();
    expect(api.getBlob).toHaveBeenCalledWith({ blob_id: "blob-1" });
    expect(api.getBackend).toHaveBeenCalledWith({ backend_id: "backend-1" });
  });
});
