import { describe, expect, it } from "vitest";
import { calculateAssetColumnCount, getAssetListRowHeight, getNextAssetSort, getNextAssetViewMode, parseAssetWorkspaceQuery, serializeAssetWorkspaceQuery } from "./asset-workspace-state";

describe("asset workspace state", () => {
  it("parses the shareable query and enforces supported values", () => {
    const parsed = parseAssetWorkspaceQuery("?q=portrait&search_mode=semantic&media_type=image&source_type=upload&sort=display_name:asc&view=large&size=242", { viewMode: "small", cardSize: 180 });

    expect(parsed).toMatchObject({
      query: "portrait",
      searchMode: "semantic",
      mediaType: "image",
      sourceType: "upload",
      sortField: "display_name",
      sortOrder: "asc",
      sortExplicit: true,
      viewMode: "large",
      cardSize: 242
    });
  });

  it("serializes only non-default workspace state", () => {
    const params = serializeAssetWorkspaceQuery({
      query: "",
      searchMode: "keyword",
      selector: "",
      mediaType: "",
      sourceType: "",
      status: "active",
      sortField: "updated_at",
      sortOrder: "desc",
      sortExplicit: false,
      viewMode: "small",
      cardSize: 180
    });

    expect(params.toString()).toBe("");
  });

  it("calculates stable columns and list density", () => {
    expect(calculateAssetColumnCount(1440, 180, 12)).toBe(7);
    expect(calculateAssetColumnCount(1440, 420, 12)).toBe(3);
    expect(getAssetListRowHeight(96)).toBe(44);
    expect(getAssetListRowHeight(480)).toBe(96);
  });

  it("cycles each column through descending, ascending, and default", () => {
    const initial = { sortField: "updated_at" as const, sortOrder: "desc" as const, sortExplicit: false };
    const descending = getNextAssetSort(initial, "updated_at");
    const ascending = getNextAssetSort(descending, "updated_at");

    expect(descending).toEqual({ sortField: "updated_at", sortOrder: "desc", sortExplicit: true });
    expect(ascending).toEqual({ sortField: "updated_at", sortOrder: "asc", sortExplicit: true });
    expect(getNextAssetSort(ascending, "updated_at")).toEqual(initial);
  });

  it("cycles list, small grid, and large grid modes", () => {
    expect(getNextAssetViewMode("list")).toBe("small");
    expect(getNextAssetViewMode("small")).toBe("large");
    expect(getNextAssetViewMode("large")).toBe("list");
  });
});
