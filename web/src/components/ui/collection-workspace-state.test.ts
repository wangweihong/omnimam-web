import { describe, expect, it } from "vitest";
import type { Collection, CollectionItem, UserAsset } from "../../shared/api/generated/asset-library-client";
import {
  buildCollectionTree,
  canReparentCollection,
  filterAndSortCollectionAssets,
  filterAndSortCollections,
  getCollectionChildren,
  getCollectionDescendantIds,
  getCollectionPath,
  getNextCollectionSort,
  toggleCollectionContentFilter
} from "./collection-workspace-state";

function collection(id: string, parentId: string | null, depth: number, sortOrder = 0): Collection {
  return {
    id,
    name: id,
    description: "",
    parent_collection_id: parentId,
    color: "#64748b",
    sort_order: sortOrder,
    depth,
    item_count: 0,
    resource_version: 1,
    created_at: "2026-07-01T00:00:00Z",
    updated_at: "2026-07-01T00:00:00Z"
  };
}

function asset(id: string, name: string, size: number, updatedAt: string): UserAsset {
  return {
    id,
    owner_user_id: "user-1",
    display_name: name,
    original_name: name,
    media_type: "image",
    format: "png",
    size_bytes: size,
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
    updated_at: updatedAt
  };
}

function item(value: UserAsset): CollectionItem {
  return {
    id: `item-${value.id}`,
    collection_id: "root",
    asset_id: value.id,
    role: "",
    sort_order: 0,
    metadata: {},
    asset: value,
    created_at: "2026-07-01T00:00:00Z",
    updated_at: "2026-07-01T00:00:00Z"
  };
}

describe("collection workspace hierarchy", () => {
  const values = [
    collection("root-b", null, 0, 2),
    collection("root-a", null, 0, 1),
    collection("child", "root-a", 1),
    collection("grandchild", "child", 2)
  ];

  it("builds sorted roots, direct children, paths, and descendants", () => {
    expect(buildCollectionTree(values).map((node) => node.collection.id)).toEqual(["root-a", "root-b"]);
    expect(getCollectionChildren(values, "root-a").map((value) => value.id)).toEqual(["child"]);
    expect(getCollectionPath(values, "grandchild").map((value) => value.id)).toEqual(["root-a", "child", "grandchild"]);
    expect([...getCollectionDescendantIds(values, "root-a")]).toEqual(["child", "grandchild"]);
  });

  it("rejects self/descendant drops and depth overflow", () => {
    expect(canReparentCollection(values, "root-a", "grandchild")).toBe(false);
    expect(canReparentCollection(values, "child", "child")).toBe(false);
    expect(canReparentCollection(values, "grandchild", null)).toBe(true);
    const deepTarget = collection("deep", null, 8);
    expect(canReparentCollection([...values, deepTarget], "child", "deep")).toBe(false);
  });
});

describe("collection workspace assets", () => {
  const first = asset("one", "Alpha.png", 20, "2026-07-02T00:00:00Z");
  const second = asset("two", "Beta.png", 10, "2026-07-03T00:00:00Z");
  const items = [item(second), item(first)];

  it("filters and sorts by the fixed collection fields", () => {
    expect(filterAndSortCollectionAssets(items, "alpha", "display_name", "asc").map((value) => value.id)).toEqual(["one"]);
    expect(filterAndSortCollectionAssets(items, "", "size_bytes", "asc").map((value) => value.id)).toEqual(["two", "one"]);
    expect(filterAndSortCollectionAssets(items, "", "updated_at", "desc").map((value) => value.id)).toEqual(["two", "one"]);
  });

  it("filters and sorts child collections using the same fixed headers", () => {
    const alpha = { ...collection("alpha", "root", 1), name: "Alpha", description: "Design", updated_at: "2026-07-02T00:00:00Z" };
    const beta = { ...collection("beta", "root", 1), name: "Beta", description: "Brand", updated_at: "2026-07-03T00:00:00Z" };

    expect(filterAndSortCollections([beta, alpha], "design", "display_name", "asc").map((value) => value.id)).toEqual(["alpha"]);
    expect(filterAndSortCollections([alpha, beta], "", "updated_at", "desc").map((value) => value.id)).toEqual(["beta", "alpha"]);
    expect(filterAndSortCollections([beta, alpha], "", "size_bytes", "asc").map((value) => value.id)).toEqual(["alpha", "beta"]);
  });

  it("switches sort direction and resets a new field to ascending", () => {
    expect(getNextCollectionSort("updated_at", "desc", "updated_at")).toEqual({ sortField: "updated_at", sortOrder: "asc" });
    expect(getNextCollectionSort("updated_at", "desc", "display_name")).toEqual({ sortField: "display_name", sortOrder: "asc" });
  });

  it("uses no active filter for mixed content and toggles a selected content type off", () => {
    expect(toggleCollectionContentFilter("all", "collections")).toBe("collections");
    expect(toggleCollectionContentFilter("collections", "collections")).toBe("all");
    expect(toggleCollectionContentFilter("assets", "collections")).toBe("collections");
    expect(toggleCollectionContentFilter("assets", "assets")).toBe("all");
  });
});
