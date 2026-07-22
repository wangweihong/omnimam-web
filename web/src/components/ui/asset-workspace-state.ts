import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MediaType, SourceType } from "../../shared/api/generated/asset-library-client";

export type AssetViewMode = "list" | "small" | "large";
export type AssetSearchMode = "keyword" | "semantic";
export type AssetStatusFilter = "active" | "archived" | "deleted";
export type AssetSortField = "display_name" | "size_bytes" | "media_type" | "format" | "created_at" | "updated_at";
export type AssetSortOrder = "asc" | "desc";

export interface AssetWorkspaceQuery {
  query: string;
  searchMode: AssetSearchMode;
  selector: string;
  mediaType: MediaType | "";
  sourceType: SourceType | "";
  status: AssetStatusFilter;
  sortField: AssetSortField;
  sortOrder: AssetSortOrder;
  sortExplicit: boolean;
  viewMode: AssetViewMode;
  cardSize: number;
}

const mediaTypes = new Set<MediaType>(["image", "video", "audio", "text", "document", "model_3d", "prompt", "prompt_template", "pdf", "other"]);
const sourceTypes = new Set<SourceType>(["upload", "canvas_output", "application_output"]);
const sortFields = new Set<AssetSortField>(["display_name", "size_bytes", "media_type", "format", "created_at", "updated_at"]);

export function clampAssetCardSize(value: number) {
  return Math.min(480, Math.max(96, Math.round(value)));
}

export function calculateAssetColumnCount(containerWidth: number, preferredCardWidth: number, gap = 12) {
  if (containerWidth <= 0) return 1;
  return Math.max(1, Math.floor((containerWidth + gap) / (clampAssetCardSize(preferredCardWidth) + gap)));
}

export function getAssetListRowHeight(cardSize: number) {
  const progress = (clampAssetCardSize(cardSize) - 96) / (480 - 96);
  return Math.round(44 + progress * 52);
}

export function getNextAssetSort(query: Pick<AssetWorkspaceQuery, "sortField" | "sortOrder" | "sortExplicit">, field: AssetSortField): Pick<AssetWorkspaceQuery, "sortField" | "sortOrder" | "sortExplicit"> {
  if (!query.sortExplicit || query.sortField !== field) return { sortField: field, sortOrder: "desc", sortExplicit: true };
  if (query.sortOrder === "desc") return { sortField: field, sortOrder: "asc", sortExplicit: true };
  return { sortField: "updated_at", sortOrder: "desc", sortExplicit: false };
}

export function getNextAssetViewMode(viewMode: AssetViewMode): AssetViewMode {
  if (viewMode === "list") return "small";
  if (viewMode === "small") return "large";
  return "list";
}

export function parseAssetWorkspaceQuery(search: string, defaults: Pick<AssetWorkspaceQuery, "viewMode" | "cardSize">): AssetWorkspaceQuery {
  const params = new URLSearchParams(search);
  const searchMode = params.get("search_mode") === "semantic" ? "semantic" : "keyword";
  const mediaType = params.get("media_type") || "";
  const sourceType = params.get("source_type") || "";
  const status = params.get("status");
  const sortExplicit = params.has("sort");
  const [rawSortField, rawSortOrder] = (params.get("sort") || "updated_at:desc").split(":");
  const viewMode = params.get("view");
  const size = Number(params.get("size"));

  return {
    query: params.get("q") || "",
    searchMode,
    selector: params.get("selector") || "",
    mediaType: mediaTypes.has(mediaType as MediaType) ? mediaType as MediaType : "",
    sourceType: sourceTypes.has(sourceType as SourceType) ? sourceType as SourceType : "",
    status: status === "archived" || status === "deleted" ? status : "active",
    sortField: sortFields.has(rawSortField as AssetSortField) ? rawSortField as AssetSortField : "updated_at",
    sortOrder: rawSortOrder === "asc" ? "asc" : "desc",
    sortExplicit,
    viewMode: viewMode === "list" || viewMode === "large" || viewMode === "small" ? viewMode : defaults.viewMode,
    cardSize: Number.isFinite(size) && size > 0 ? clampAssetCardSize(size) : clampAssetCardSize(defaults.cardSize)
  };
}

export function serializeAssetWorkspaceQuery(query: AssetWorkspaceQuery) {
  const params = new URLSearchParams();
  if (query.query) params.set("q", query.query);
  if (query.searchMode !== "keyword") params.set("search_mode", query.searchMode);
  if (query.selector) params.set("selector", query.selector);
  if (query.mediaType) params.set("media_type", query.mediaType);
  if (query.sourceType) params.set("source_type", query.sourceType);
  if (query.status !== "active") params.set("status", query.status);
  if (query.sortExplicit || `${query.sortField}:${query.sortOrder}` !== "updated_at:desc") params.set("sort", `${query.sortField}:${query.sortOrder}`);
  if (query.viewMode !== "small") params.set("view", query.viewMode);
  if (query.cardSize !== 180) params.set("size", String(clampAssetCardSize(query.cardSize)));
  return params;
}

export function assetWorkspaceQueryKey(query: AssetWorkspaceQuery) {
  return serializeAssetWorkspaceQuery({ ...query, viewMode: "small", cardSize: 180 }).toString();
}

interface AssetWorkspaceStore {
  viewMode: AssetViewMode;
  cardSize: number;
  selectedIds: string[];
  focusedAssetId?: string;
  selectionAnchorId?: string;
  scrollByQuery: Record<string, number>;
  viewerPanelWidth: number;
  viewerPanelCollapsed: boolean;
  setViewMode: (viewMode: AssetViewMode) => void;
  setCardSize: (cardSize: number) => void;
  setSelectedIds: (selectedIds: string[]) => void;
  setFocusedAssetId: (focusedAssetId?: string) => void;
  setSelectionAnchorId: (selectionAnchorId?: string) => void;
  setScrollTop: (queryKey: string, scrollTop: number) => void;
  setViewerPanelWidth: (viewerPanelWidth: number) => void;
  setViewerPanelCollapsed: (viewerPanelCollapsed: boolean) => void;
  clearSelection: () => void;
}

export const useAssetWorkspaceStore = create<AssetWorkspaceStore>()(persist((set) => ({
  viewMode: "small",
  cardSize: 180,
  selectedIds: [],
  scrollByQuery: {},
  viewerPanelWidth: 360,
  viewerPanelCollapsed: false,
  setViewMode: (viewMode) => set({ viewMode }),
  setCardSize: (cardSize) => set({ cardSize: clampAssetCardSize(cardSize) }),
  setSelectedIds: (selectedIds) => set({ selectedIds }),
  setFocusedAssetId: (focusedAssetId) => set({ focusedAssetId }),
  setSelectionAnchorId: (selectionAnchorId) => set({ selectionAnchorId }),
  setScrollTop: (queryKey, scrollTop) => set((state) => ({ scrollByQuery: { ...state.scrollByQuery, [queryKey]: scrollTop } })),
  setViewerPanelWidth: (viewerPanelWidth) => set({ viewerPanelWidth: Math.min(560, Math.max(300, Math.round(viewerPanelWidth))) }),
  setViewerPanelCollapsed: (viewerPanelCollapsed) => set({ viewerPanelCollapsed }),
  clearSelection: () => set({ selectedIds: [], selectionAnchorId: undefined })
}), {
  name: "omnimam-asset-workspace",
  partialize: (state) => ({
    viewMode: state.viewMode,
    cardSize: state.cardSize,
    scrollByQuery: state.scrollByQuery,
    viewerPanelWidth: state.viewerPanelWidth,
    viewerPanelCollapsed: state.viewerPanelCollapsed
  })
}));
