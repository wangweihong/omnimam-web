import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { UserAsset } from "../../shared/api/generated/asset-library-client";
import { useAssetMediaUrl } from "./asset-browser";
import { useAssetRepresentationContentUrl } from "./asset-representation-content";

const api = vi.hoisted(() => ({ listRepresentations: vi.fn(), readContent: vi.fn() }));

vi.mock("../../shared/api/generated/asset-library-client", () => ({
  list_asset_representations: api.listRepresentations,
  read_asset_representation_content: api.readContent,
}));

beforeEach(() => {
  api.listRepresentations.mockReset();
  api.readContent.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useAssetRepresentationContentUrl", () => {
  it("loads protected content and revokes its object URL on unmount", async () => {
    const blob = new Blob(["media"], { type: "video/mp4" });
    api.readContent.mockResolvedValue(blob);
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:asset-preview");
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;

    const { result, unmount } = renderHook(
      () => useAssetRepresentationContentUrl("representation-1", true),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data).toBe("blob:asset-preview"));
    expect(api.readContent).toHaveBeenCalledWith(
      { representation_id: "representation-1", disposition: "inline" },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(createObjectURL).toHaveBeenCalledWith(blob);

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:asset-preview");
  });

  it("loads a ready thumbnail through the protected content endpoint", async () => {
    const blob = new Blob(["thumbnail"], { type: "image/png" });
    api.listRepresentations.mockResolvedValue({
      total: 1,
      items: [{
        id: "thumbnail-1",
        asset_version_id: "version-1",
        representation_type: "thumbnail",
        profile: "default",
        profile_version: "1",
        status: "ready",
        required: true,
        retry_count: 0,
        resource_version: 1,
        created_at: "2026-08-05T00:00:00Z",
        updated_at: "2026-08-05T00:00:00Z",
      }],
    });
    api.readContent.mockResolvedValue(blob);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:asset-thumbnail");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    const asset: UserAsset = {
      id: "asset-1",
      owner_user_id: "user-1",
      display_name: "clip.mp4",
      media_type: "video",
      format: "mp4",
      size_bytes: 10,
      source_type: "upload",
      status: "active",
      current_version_id: "version-1",
      thumbnail_status: "ready",
      labels: {},
      tags: [],
      label_sources: {},
      tag_sources: {},
      resource_version: 1,
      created_at: "2026-08-05T00:00:00Z",
      updated_at: "2026-08-05T00:00:00Z",
    };

    const { result } = renderHook(() => useAssetMediaUrl(asset, "thumbnail", true), { wrapper });

    await waitFor(() => expect(result.current.data).toBe("blob:asset-thumbnail"));
    expect(api.listRepresentations).toHaveBeenCalledWith(
      { asset_version_id: "version-1" },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(api.readContent).toHaveBeenCalledWith(
      { representation_id: "thumbnail-1", disposition: "inline" },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });
});
