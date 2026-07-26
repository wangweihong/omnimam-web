import { cleanup, fireEvent, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Collection, UserAsset } from "../../shared/api/generated/asset-library-client";
import {
  AssetQuickDetailPanel,
  CollectionFolderBrowser,
  CollectionTreeDialog,
} from "./collection-workspace";
import { TooltipProvider } from "./tooltip";

afterEach(cleanup);

function renderWithProviders(node: ReactNode) {
  return render(<TooltipProvider>{node}</TooltipProvider>);
}

function collection(id: string, parentId: string | null, depth: number, itemCount = 0): Collection {
  return {
    id,
    name: id,
    description: "",
    parent_collection_id: parentId,
    color: "#64748b",
    sort_order: 0,
    depth,
    item_count: itemCount,
    resource_version: 1,
    created_at: "2026-07-01T00:00:00Z",
    updated_at: "2026-07-01T00:00:00Z",
  };
}

function asset(): UserAsset {
  return {
    id: "asset-1",
    owner_user_id: "user-1",
    display_name: "still.png",
    original_name: "still.png",
    media_type: "image",
    format: "png",
    size_bytes: 1024,
    width: 1920,
    height: 1080,
    source_type: "upload",
    status: "active",
    thumbnail_status: "none",
    preview_status: "none",
    labels: {},
    tags: [],
    label_sources: {},
    tag_sources: {},
    reference_count: 0,
    resource_version: 1,
    created_at: "2026-07-01T00:00:00Z",
    updated_at: "2026-07-02T00:00:00Z",
  };
}

describe("CollectionFolderBrowser", () => {
  it("shows direct child and asset counts and opens a folder on double click", () => {
    const root = collection("root", null, 0, 3);
    const child = collection("child", "root", 1);
    const onOpen = vi.fn();
    const view = renderWithProviders(
      <CollectionFolderBrowser
        collections={[root]}
        allCollections={[root, child]}
        mode="large"
        root
        canManage
        onOpen={onOpen}
        onCreateChild={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(view.getByText(/1 个子集合 · 3 个素材|1 child collections · 3 assets/)).toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: /root/ }));
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.doubleClick(view.getByRole("button", { name: /root/ }));
    expect(onOpen).toHaveBeenCalledWith(root);
  });

  it("keeps keyboard entry available", () => {
    const root = collection("root", null, 0);
    const onOpen = vi.fn();
    const view = renderWithProviders(
      <CollectionFolderBrowser
        collections={[root]}
        allCollections={[root]}
        mode="large"
        root
        canManage
        onOpen={onOpen}
        onCreateChild={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    fireEvent.keyDown(view.getByRole("button", { name: /root/ }), { key: "Enter" });
    expect(onOpen).toHaveBeenCalledWith(root);
  });

  it("keeps the selection column empty and aligns the sequence after it in list view", () => {
    const root = collection("root", null, 0);
    const view = renderWithProviders(
      <CollectionFolderBrowser
        collections={[root]}
        allCollections={[root]}
        mode="list"
        canManage
        onOpen={vi.fn()}
        onCreateChild={vi.fn()}
        onRename={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    const row = view.getByRole("button", { name: /root/ });

    expect(row.children[0]).toHaveClass("collection-folder-selection-spacer");
    expect(row.children[1]).toHaveClass("table-sequence-cell");
    expect(row.children[1]).toHaveTextContent("1");
    expect(row.children[2]).toHaveClass("collection-folder-list-identity");
  });
});

describe("AssetQuickDetailPanel", () => {
  it("shows quick metadata and opens complete details", () => {
    const value = asset();
    const onOpenDetails = vi.fn();
    const view = renderWithProviders(
      <AssetQuickDetailPanel
        asset={value}
        canReadContent={false}
        onClose={vi.fn()}
        onOpenDetails={onOpenDetails}
      />,
    );

    expect(view.getByText("1920 × 1080")).toBeInTheDocument();
    expect(view.getByText("1.0 KB")).toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: /完整详情|Full details/ }));
    expect(onOpenDetails).toHaveBeenCalledWith(value);
  });
});

describe("CollectionTreeDialog", () => {
  it("expands the current collection ancestry and closes before a node action", () => {
    const root = collection("root", null, 0);
    const child = collection("child", "root", 1);
    const grandchild = collection("grandchild", "child", 2);
    const onOpenChange = vi.fn();
    const onRename = vi.fn();
    const view = renderWithProviders(
      <CollectionTreeDialog
        open
        collections={[root, child, grandchild]}
        currentId="grandchild"
        canManage
        onOpenChange={onOpenChange}
        onNavigate={vi.fn()}
        onCreateChild={vi.fn()}
        onRename={onRename}
        onDelete={vi.fn()}
        onReparent={vi.fn()}
      />,
    );

    expect(view.getByText("grandchild", { selector: "strong" })).toBeInTheDocument();
    const renameButtons = view.getAllByRole("button", { name: /重命名集合|Rename collection/ });
    fireEvent.click(renameButtons[0]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onRename).toHaveBeenCalledWith(root);
  });
});
