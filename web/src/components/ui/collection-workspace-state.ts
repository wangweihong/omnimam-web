import type { Collection, CollectionItem, UserAsset } from "../../shared/api/generated/asset-library-client";
import type { AssetSortField, AssetSortOrder } from "./asset-workspace-state";

export type CollectionContentFilter = "all" | "collections" | "assets";

export function toggleCollectionContentFilter(
  current: CollectionContentFilter,
  requested: Exclude<CollectionContentFilter, "all">
): CollectionContentFilter {
  return current === requested ? "all" : requested;
}

export interface CollectionTreeNode {
  collection: Collection;
  children: CollectionTreeNode[];
}

export function buildCollectionTree(collections: Collection[]) {
  const childrenByParent = new Map<string | null, Collection[]>();
  for (const collection of collections) {
    const parentId = collection.parent_collection_id || null;
    const children = childrenByParent.get(parentId) || [];
    children.push(collection);
    childrenByParent.set(parentId, children);
  }
  const byOrder = (left: Collection, right: Collection) => left.sort_order - right.sort_order || left.name.localeCompare(right.name);
  for (const children of childrenByParent.values()) children.sort(byOrder);
  const build = (collection: Collection, lineage: Set<string>): CollectionTreeNode => {
    if (lineage.has(collection.id)) return { collection, children: [] };
    const nextLineage = new Set(lineage);
    nextLineage.add(collection.id);
    return {
      collection,
      children: (childrenByParent.get(collection.id) || []).map((child) => build(child, nextLineage))
    };
  };
  return (childrenByParent.get(null) || []).map((collection) => build(collection, new Set()));
}

export function getCollectionChildren(collections: Collection[], parentId: string | null) {
  return collections
    .filter((collection) => (collection.parent_collection_id || null) === parentId)
    .sort((left, right) => left.sort_order - right.sort_order || left.name.localeCompare(right.name));
}

export function getCollectionPath(collections: Collection[], collectionId: string) {
  const byId = new Map(collections.map((collection) => [collection.id, collection]));
  const path: Collection[] = [];
  const seen = new Set<string>();
  let current = byId.get(collectionId);
  while (current && !seen.has(current.id)) {
    path.unshift(current);
    seen.add(current.id);
    current = current.parent_collection_id ? byId.get(current.parent_collection_id) : undefined;
  }
  return path;
}

export function getCollectionDescendantIds(collections: Collection[], collectionId: string) {
  const result = new Set<string>();
  const queue = [collectionId];
  while (queue.length) {
    const parentId = queue.shift();
    for (const child of collections) {
      if (child.parent_collection_id === parentId && !result.has(child.id)) {
        result.add(child.id);
        queue.push(child.id);
      }
    }
  }
  return result;
}

export function canReparentCollection(collections: Collection[], collectionId: string, targetParentId: string | null) {
  const collection = collections.find((item) => item.id === collectionId);
  if (!collection) return false;
  if (targetParentId === collectionId || getCollectionDescendantIds(collections, collectionId).has(targetParentId || "")) return false;
  const subtreeDepth = Math.max(0, ...[collection, ...collections.filter((item) => getCollectionDescendantIds(collections, collectionId).has(item.id))].map((item) => item.depth - collection.depth));
  const targetDepth = targetParentId ? (collections.find((item) => item.id === targetParentId)?.depth ?? 8) + 1 : 0;
  return targetDepth + subtreeDepth <= 8;
}

export function filterAndSortCollectionAssets(
  items: CollectionItem[],
  query: string,
  sortField: AssetSortField,
  sortOrder: AssetSortOrder
) {
  const normalized = query.trim().toLocaleLowerCase();
  const assets = items.map((item) => item.asset).filter((asset): asset is UserAsset => Boolean(asset));
  const filtered = normalized
    ? assets.filter((asset) => `${asset.display_name} ${asset.original_name} ${asset.format}`.toLocaleLowerCase().includes(normalized))
    : assets;
  const direction = sortOrder === "asc" ? 1 : -1;
  return filtered.sort((left, right) => {
    let comparison = 0;
    if (sortField === "display_name") comparison = left.display_name.localeCompare(right.display_name);
    else if (sortField === "size_bytes") comparison = left.size_bytes - right.size_bytes;
    else if (sortField === "updated_at") comparison = left.updated_at.localeCompare(right.updated_at);
    else comparison = String(left[sortField] || "").localeCompare(String(right[sortField] || ""));
    return comparison * direction || left.display_name.localeCompare(right.display_name);
  });
}

export function filterAndSortCollections(
  collections: Collection[],
  query: string,
  sortField: AssetSortField,
  sortOrder: AssetSortOrder
) {
  const normalized = query.trim().toLocaleLowerCase();
  const filtered = normalized
    ? collections.filter((collection) => `${collection.name} ${collection.description}`.toLocaleLowerCase().includes(normalized))
    : collections;
  const direction = sortOrder === "asc" ? 1 : -1;
  return [...filtered].sort((left, right) => {
    let comparison = 0;
    if (sortField === "display_name") comparison = left.name.localeCompare(right.name);
    else if (sortField === "updated_at") comparison = left.updated_at.localeCompare(right.updated_at);
    else comparison = left.name.localeCompare(right.name);
    return comparison * direction || left.name.localeCompare(right.name);
  });
}

export function getNextCollectionSort(
  currentField: AssetSortField,
  currentOrder: AssetSortOrder,
  field: AssetSortField
) {
  if (currentField !== field) return { sortField: field, sortOrder: "asc" as const };
  return { sortField: field, sortOrder: currentOrder === "asc" ? "desc" as const : "asc" as const };
}
