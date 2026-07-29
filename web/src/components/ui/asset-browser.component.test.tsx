import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Collection, UserAsset } from "../../shared/api/generated/asset-library-client";
import { AssetBrowser } from "./asset-browser";
import { CollectionFolderBrowser } from "./collection-workspace";

const virtualizerSpies = vi.hoisted(() => ({
  measure: vi.fn(),
  options: [] as Array<{ enabled?: boolean; initialOffset?: number }>,
}));

vi.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: (options: { count: number; enabled?: boolean; initialOffset?: number }) => {
    virtualizerSpies.options.push(options);
    return {
      getVirtualItems: () => options.enabled === false ? [] : Array.from({ length: options.count }, (_, index) => ({ key: index, index, start: index * 84 })),
      getTotalSize: () => options.enabled === false ? 0 : options.count * 84,
      measure: virtualizerSpies.measure,
      measureElement: vi.fn(),
      scrollToIndex: vi.fn(),
    };
  },
}));

function asset(): UserAsset {
  return {
    id: "asset-1",
    owner_user_id: "user-1",
    display_name: "still.png",
    original_name: "still.png",
    media_type: "image",
    format: "png",
    size_bytes: 10,
    source_type: "upload",
    status: "active",
    current_version_id: "version-1",
    thumbnail_status: "none",
    preview_status: "none",
    labels: {},
    tags: [],
    label_sources: {},
    tag_sources: {},
    resource_version: 1,
    created_at: "2026-07-22T00:00:00Z",
    updated_at: "2026-07-22T00:00:00Z",
  };
}

function videoAsset(): UserAsset {
  return {
    ...asset(),
    id: "asset-2",
    display_name: "clip.mp4",
    original_name: "clip.mp4",
    media_type: "video",
    format: "mp4",
    width: 1920,
    height: 1080,
    duration_seconds: 3723.9,
  };
}

function collection(): Collection {
  return {
    id: "collection-child",
    name: "Child collection",
    description: "",
    parent_collection_id: "collection-parent",
    color: "#64748b",
    sort_order: 0,
    depth: 1,
    item_count: 0,
    resource_version: 1,
    created_at: "2026-07-22T00:00:00Z",
    updated_at: "2026-07-22T00:00:00Z",
  };
}

function renderBrowser(items = [asset()], options: {
  mode?: "list" | "small" | "large";
  selectedMediaType?: UserAsset["media_type"] | "";
  itemIndexOffset?: number;
  compactHeader?: boolean;
  beforeItems?: ReactNode;
  hasNonAssetItems?: boolean;
  onSelectionChange?: (ids: Set<string>, anchorId?: string) => void;
  active?: boolean;
} = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <AssetBrowser
        assets={items}
        mode={options.mode ?? "small"}
        cardSize={160}
        sortField="updated_at"
        sortOrder="desc"
        sortExplicit={false}
        selectedMediaType={options.selectedMediaType}
        itemIndexOffset={options.itemIndexOffset}
        compactHeader={options.compactHeader}
        beforeItems={options.beforeItems}
        hasNonAssetItems={options.hasNonAssetItems}
        selectedIds={new Set()}
        queryKey="query"
        active={options.active}
        allowControlledPreview={false}
        onOpen={vi.fn()}
        onLoadMore={vi.fn()}
        onRetryLoadMore={vi.fn()}
        onSelectionChange={options.onSelectionChange ?? vi.fn()}
        onFocusedAssetChange={vi.fn()}
        onScrollTopChange={vi.fn()}
        onSortChange={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

function AssetBrowserVisibilityHarness() {
  const [active, setActive] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setActive(true)}>Show list</button>
      <AssetBrowser
        assets={[asset()]}
        mode="list"
        cardSize={160}
        sortField="updated_at"
        sortOrder="desc"
        sortExplicit={false}
        selectedIds={new Set()}
        queryKey="query"
        initialScrollTop={140}
        active={active}
        allowControlledPreview={false}
        onOpen={vi.fn()}
        onLoadMore={vi.fn()}
        onRetryLoadMore={vi.fn()}
        onSelectionChange={vi.fn()}
        onFocusedAssetChange={vi.fn()}
        onScrollTopChange={vi.fn()}
        onSortChange={vi.fn()}
      />
    </>
  );
}

describe("AssetBrowser visibility restoration", () => {
  afterEach(() => {
    cleanup();
    virtualizerSpies.measure.mockClear();
    virtualizerSpies.options.length = 0;
  });

  it("pauses hidden measurements, then restores the saved offset and remeasures after returning from details", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = render(
      <QueryClientProvider client={client}>
        <AssetBrowserVisibilityHarness />
      </QueryClientProvider>,
    );
    const measureCountWhileHidden = virtualizerSpies.measure.mock.calls.length;

    expect(virtualizerSpies.options.some(({ enabled }) => enabled === false)).toBe(true);
    expect(view.container.querySelector('[data-slot="asset-virtual-row"]')).not.toBeInTheDocument();

    fireEvent.click(view.getByRole("button", { name: "Show list" }));

    expect(view.container.querySelector<HTMLElement>('[data-slot="asset-browser"]')?.scrollTop).toBe(140);
    expect(virtualizerSpies.measure.mock.calls.length).toBeGreaterThan(measureCountWhileHidden);
    expect(virtualizerSpies.options[virtualizerSpies.options.length - 1]).toMatchObject({ enabled: true, initialOffset: 140 });
    expect(view.container.querySelector('[data-slot="asset-virtual-row"]')).toBeInTheDocument();
  });
});

describe("AssetBrowser collection interaction", () => {
  afterEach(cleanup);

  it("does not start marquee selection when double-clicking a child collection", () => {
    const child = collection();
    const onOpen = vi.fn();
    const onSelectionChange = vi.fn();
    const view = renderBrowser([], {
      mode: "small",
      hasNonAssetItems: true,
      onSelectionChange,
      beforeItems: (
        <CollectionFolderBrowser
          collections={[child]}
          allCollections={[child]}
          mode="small"
          canManage
          onOpen={onOpen}
          onCreateChild={vi.fn()}
          onRename={vi.fn()}
          onDelete={vi.fn()}
        />
      ),
    });
    const browser = view.container.querySelector<HTMLElement>('[data-slot="asset-browser"]')!;
    const folder = view.getByRole("button", { name: /Child collection/ });
    const setPointerCapture = vi.fn();
    Object.defineProperty(browser, "setPointerCapture", { configurable: true, value: setPointerCapture });

    fireEvent.pointerDown(folder, { button: 0, pointerId: 1 });
    fireEvent.doubleClick(folder);

    expect(setPointerCapture).not.toHaveBeenCalled();
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(onOpen).toHaveBeenCalledWith(child);
  });
});

describe("AssetBrowser hover card", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("opens after keyboard focus delay and closes immediately on click", () => {
    const view = renderBrowser();
    const item = view.container.querySelector<HTMLElement>('[data-slot="asset-card"]');
    expect(item).not.toBeNull();
    fireEvent.focus(item!);
    act(() => vi.advanceTimersByTime(199));
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).toBeInTheDocument();
    fireEvent.click(item!);
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).not.toBeInTheDocument();
  });

  it("opens from pointer hover only over the thumbnail area", () => {
    const view = renderBrowser();
    const copy = view.container.querySelector<HTMLElement>('[data-slot="asset-card-copy"]')!;
    const thumbnail = view.container.querySelector<HTMLElement>('[data-slot="asset-card-preview"]')!;

    fireEvent.pointerEnter(copy, { pointerType: "mouse" });
    act(() => vi.advanceTimersByTime(250));
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).not.toBeInTheDocument();

    fireEvent.pointerEnter(thumbnail, { pointerType: "mouse" });
    act(() => vi.advanceTimersByTime(200));
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).toBeInTheDocument();
  });

  it("does not enable the hover surface on coarse or non-hover pointers", () => {
    vi.mocked(window.matchMedia).mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() } as unknown as MediaQueryList);
    const view = renderBrowser();
    const item = view.container.querySelector<HTMLElement>('[data-slot="asset-card"]');
    fireEvent.focus(item!);
    act(() => vi.advanceTimersByTime(250));
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).not.toBeInTheDocument();
  });

  it("removes the card when its virtual item unmounts", () => {
    const view = renderBrowser();
    const item = view.container.querySelector<HTMLElement>('[data-slot="asset-card"]')!;
    fireEvent.focus(item);
    act(() => vi.advanceTimersByTime(200));
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).toBeInTheDocument();
    view.unmount();
    expect(document.querySelector('[data-slot="asset-hover-preview"]')).not.toBeInTheDocument();
  });
});

describe("AssetBrowser small view metadata", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    });
  });

  afterEach(cleanup);

  it("shows image dimensions", () => {
    const image = { ...asset(), width: 2048, height: 1365 };
    const view = renderBrowser([image]);

    expect(view.getByText("2048 × 1365")).toBeInTheDocument();
  });

  it("shows video dimensions and duration as hours, minutes, and seconds", () => {
    const view = renderBrowser([videoAsset()]);

    expect(view.getByText("1920 × 1080 · 01:02:03")).toBeInTheDocument();
  });

  it("keeps missing video metadata explicit", () => {
    const video = { ...videoAsset(), width: undefined, height: undefined, duration_seconds: undefined };
    const view = renderBrowser([video]);

    expect(view.getByText("- · -")).toBeInTheDocument();
  });
});

describe("AssetBrowser conditional list columns", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    });
  });

  afterEach(cleanup);

  it("shows dimensions and whole megapixels for the image filter", () => {
    const image = { ...asset(), width: 2048, height: 1365 };
    const view = renderBrowser([image], { mode: "list", selectedMediaType: "image" });

    expect(view.getByRole("columnheader", { name: /宽高|Dimensions/ })).toBeInTheDocument();
    expect(view.getByRole("columnheader", { name: /像素|Pixels/ })).toBeInTheDocument();
    expect(view.getByText("2048 × 1365")).toBeInTheDocument();
    expect(view.getByText(/3 (?:百万像素|mp)/)).toBeInTheDocument();
  });

  it("shows dimensions and duration for the video filter", () => {
    const view = renderBrowser([videoAsset()], { mode: "list", selectedMediaType: "video" });

    expect(view.getByRole("columnheader", { name: /宽高|Dimensions/ })).toBeInTheDocument();
    expect(view.getByRole("columnheader", { name: /时长|Duration/ })).toBeInTheDocument();
    expect(view.getByText("1920 × 1080")).toBeInTheDocument();
    expect(view.getByText("01:02:03")).toBeInTheDocument();
  });

  it("keeps conditional columns hidden without a single image or video filter", () => {
    const view = renderBrowser([asset()], { mode: "list" });

    expect(view.queryByRole("columnheader", { name: /宽高|Dimensions/ })).not.toBeInTheDocument();
    expect(view.queryByRole("columnheader", { name: /像素|Pixels/ })).not.toBeInTheDocument();
    expect(view.queryByRole("columnheader", { name: /时长|Duration/ })).not.toBeInTheDocument();
  });

  it("continues list sequence numbers after collection folders", () => {
    const view = renderBrowser([asset()], { mode: "list", itemIndexOffset: 2 });

    expect(view.getByText("3")).toBeInTheDocument();
  });

  it.each([
    ["standard", false],
    ["collection", true],
  ])("places the checkbox before the sequence in the %s asset list", (_label, compactHeader) => {
    const view = renderBrowser([asset()], { mode: "list", compactHeader });
    const header = view.container.querySelector<HTMLElement>('[data-slot="asset-list-header"]');
    const row = view.container.querySelector<HTMLElement>("[data-asset-id='asset-1']");

    expect(header?.children[0].querySelector("[role='checkbox']")).not.toBeNull();
    expect(header?.children[1]).toHaveTextContent(/序号|Sequence/);
    expect(row?.children[0].querySelector("[role='checkbox']")).not.toBeNull();
    expect(row?.children[1]).toHaveClass("table-sequence-cell");
    expect(row?.children[1]).toHaveTextContent("1");
  });
});
