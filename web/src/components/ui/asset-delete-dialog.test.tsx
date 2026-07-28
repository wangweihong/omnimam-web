import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { BatchDeleteAssetsResponse } from "@/shared/api/generated/asset-library-client";
import { AssetDeleteDialog } from "./asset-delete-dialog";

describe("AssetDeleteDialog", () => {
  afterEach(async () => {
    cleanup();
    await setLanguagePreference("en-US");
  });

  it("applies one hard-delete mode to the batch and renders every item result", async () => {
    await setLanguagePreference("en-US");
    const response: BatchDeleteAssetsResponse = {
      total: 2,
      success: 1,
      fail: 1,
      results: [
        { id: "asset-1", success: true, hard_delete: true },
        {
          id: "asset-2",
          success: false,
          hard_delete: true,
          error: {
            code: "ASSET_DELETE_BLOCKED",
            value: 40901,
            message: "blocked",
            messages: { "zh-CN": "素材仍被引用", "en-US": "Asset is still referenced" },
            retryable: false,
          },
        },
      ],
    };
    const onDelete = vi.fn().mockResolvedValue(response);
    const onCompleted = vi.fn();

    render(
      <AssetDeleteDialog
        items={[{ id: "asset-1", name: "One" }, { id: "asset-2", name: "Two" }]}
        onClose={() => undefined}
        onDelete={onDelete}
        onCompleted={onCompleted}
      />,
    );

    fireEvent.click(screen.getByRole("switch", { name: "Delete permanently" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));

    await screen.findByText("2 total, 1 succeeded, 1 failed");
    expect(onDelete).toHaveBeenCalledWith(true);
    expect(onCompleted).toHaveBeenCalledWith(response, true);
    expect(screen.getByText("One")).toBeInTheDocument();
    expect(screen.getByText("Permanently deleted")).toBeInTheDocument();
    expect(screen.getByText("Two")).toBeInTheDocument();
    expect(screen.getByText("Asset is still referenced")).toBeInTheDocument();
  });

  it("closes a successful single soft delete after reporting completion", async () => {
    await setLanguagePreference("en-US");
    const response: BatchDeleteAssetsResponse = {
      total: 1,
      success: 1,
      fail: 0,
      results: [{ id: "asset-1", success: true, hard_delete: false }],
    };
    const onClose = vi.fn();
    const onCompleted = vi.fn();

    render(
      <AssetDeleteDialog
        items={[{ id: "asset-1", name: "One" }]}
        onClose={onClose}
        onDelete={() => Promise.resolve(response)}
        onCompleted={onCompleted}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Move to recycle bin" }));

    await waitFor(() => expect(onCompleted).toHaveBeenCalledWith(response, false));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("blocks item batches larger than the SSOT limit", async () => {
    await setLanguagePreference("en-US");
    const onDelete = vi.fn();
    render(
      <AssetDeleteDialog
        items={Array.from({ length: 201 }, (_, index) => ({ id: `asset-${index}`, name: `Asset ${index}` }))}
        onClose={() => undefined}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText("A batch can contain at most 200 assets. Reduce the selection and try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move to recycle bin" })).toBeDisabled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("uses permanent-only copy for recycle-bin items", async () => {
    await setLanguagePreference("en-US");
    render(
      <AssetDeleteDialog
        items={[{ id: "asset-1", name: "One" }]}
        permanent
        onClose={() => undefined}
        onDelete={() => Promise.resolve({ total: 0, success: 0, fail: 0, results: [] })}
      />,
    );

    expect(screen.getByRole("heading", { name: "Permanently delete asset" })).toBeInTheDocument();
    expect(screen.getByText("Permanently delete “One” and any blobs no longer referenced.")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});
