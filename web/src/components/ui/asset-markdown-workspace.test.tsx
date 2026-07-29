import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type {
  AssetDetail,
  AssetRepresentation,
  AssetVersion,
  CompleteAssetUploadResponse,
  UserAsset,
} from "../../shared/api/generated/asset-library-client";
import { ToastProvider } from "../ToastViewport";
import type { AssetMarkdownSource } from "./asset-markdown";
import { AssetMarkdownWorkspace, MarkdownDocument } from "./asset-markdown-workspace";
import { TooltipProvider } from "./tooltip";

const api = vi.hoisted(() => ({
  createVersion: vi.fn(),
  readContent: vi.fn(),
  setCurrent: vi.fn(),
  getAccess: vi.fn(),
  uploadVersion: vi.fn(),
}));

vi.mock("@uiw/react-codemirror", () => ({
  default: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <textarea aria-label="mock-markdown-editor" value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}));

vi.mock("../../shared/api/generated/asset-library-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../shared/api/generated/asset-library-client")>(),
  create_asset_version: api.createVersion,
  read_asset_representation_content: api.readContent,
  set_current_asset_version: api.setCurrent,
  get_asset_representation_access_url: api.getAccess,
}));

vi.mock("./asset-upload-queue", async (importOriginal) => ({
  ...await importOriginal<typeof import("./asset-upload-queue")>(),
  uploadAssetFileVersion: api.uploadVersion,
}));

const asset: UserAsset = {
  id: "asset-1",
  owner_user_id: "user-1",
  display_name: "README.md",
  original_name: "README.md",
  media_type: "text",
  format: "md",
  size_bytes: 120,
  source_type: "upload",
  status: "active",
  current_version_id: "version-1",
  thumbnail_status: "none",
  labels: {},
  tags: [],
  label_sources: {},
  tag_sources: {},
  resource_version: 1,
  created_at: "2026-07-29T00:00:00Z",
  updated_at: "2026-07-29T00:00:00Z",
};

const version: AssetVersion = {
  id: "version-1",
  asset_id: asset.id,
  owner_user_id: "user-1",
  version_no: 1,
  status: "ready",
  source_type: "asset_edit",
  content: { format: "markdown", text: "# Original", preserved: true },
  profile_version: "canonical-v1",
  expected_count: 0,
  completed_count: 0,
  failed_count: 0,
  resource_version: 1,
  created_at: "2026-07-29T00:00:00Z",
  updated_at: "2026-07-29T00:00:00Z",
};

const originalRepresentation: AssetRepresentation = {
  id: "representation-1",
  asset_version_id: version.id,
  representation_type: "original",
  profile: "original",
  profile_version: "default-v1",
  format: "md",
  mime_type: "text/markdown",
  status: "ready",
  required: true,
  retry_count: 0,
  resource_version: 1,
  created_at: "2026-07-29T00:00:00Z",
  updated_at: "2026-07-29T00:00:00Z",
};

const detail: AssetDetail = {
  asset,
  current_version: version,
  versions: [version],
  representations: [originalRepresentation],
  collections: [],
  reference_summary: { reference_count: 0, sources: [] },
};

const createdVersion: AssetVersion = { ...version, id: "version-2", version_no: 2, content: { format: "markdown", text: "# Updated", preserved: true } };

beforeEach(async () => {
  vi.clearAllMocks();
  api.createVersion.mockResolvedValue(createdVersion);
  api.readContent.mockResolvedValue(new Blob(["# Uploaded"], { type: "text/markdown" }));
  api.setCurrent.mockResolvedValue({ ...asset, current_version_id: createdVersion.id });
  api.getAccess.mockResolvedValue({ representation_id: originalRepresentation.id, access_url: "/download/readme.md", expires_at: "2026-07-29T01:00:00Z" });
  api.uploadVersion.mockResolvedValue(uploadResponse());
  await setLanguagePreference("en-US");
});

afterEach(async () => {
  cleanup();
  await setLanguagePreference("en-US");
});

describe("MarkdownDocument", () => {
  it("renders GFM, highlights code, prefixes headings, and blocks unsafe content", () => {
    const { container } = render(
      <TooltipProvider>
        <MarkdownDocument content={`# Heading

| A | B |
| - | - |
| 1 | 2 |

- [x] done

\`\`\`js
const value = 1
\`\`\`

[external](https://example.com)
[unsafe](javascript:alert(1))
![relative](./image.png)
<script>alert("x")</script>`} />
      </TooltipProvider>,
    );

    expect(screen.getByRole("heading", { name: "Heading" })).toHaveAttribute("id", "markdown-heading");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(container.querySelector(".task-list-item input")).toBeChecked();
    expect(container.querySelector("code.language-js")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "external" })).toHaveAttribute("target", "_blank");
    expect(screen.getByText("unsafe").closest("a")).not.toHaveAttribute("href");
    expect(screen.getByText("relative")).toHaveClass("asset-markdown-image-placeholder");
    expect(container.querySelector("script")).not.toBeInTheDocument();
  });
});

describe("AssetMarkdownWorkspace version saving", () => {
  it("creates a canonical version, preserves canonical fields, and sets it current", async () => {
    const source: AssetMarkdownSource = {
      kind: "canonical",
      content: "# Original",
      contentKey: "text",
      canonicalContent: version.content!,
      profileVersion: version.profile_version,
    };
    renderWorkspace(source);

    fireEvent.change(await screen.findByLabelText("mock-markdown-editor"), { target: { value: "# Updated" } });
    fireEvent.click(screen.getByRole("button", { name: "Save as new version" }));

    await waitFor(() => expect(api.createVersion).toHaveBeenCalledWith(
      { asset_id: asset.id },
      {
        canonical_content: { format: "markdown", text: "# Updated", preserved: true },
        profile_version: "canonical-v1",
      },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    ));
    expect(api.setCurrent).toHaveBeenCalledWith(
      { asset_id: asset.id, version_id: createdVersion.id },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("uploads an edited original with target_asset_id semantics and then sets it current", async () => {
    const source: AssetMarkdownSource = {
      kind: "representation",
      representation: originalRepresentation,
      fileName: "README.md",
      mimeType: "text/markdown",
      profileVersion: version.profile_version,
    };
    renderWorkspace(source, { canUpdate: false, canUpload: true });

    fireEvent.change(await screen.findByLabelText("mock-markdown-editor"), { target: { value: "# Uploaded update" } });
    fireEvent.click(screen.getByRole("button", { name: "Save as new version" }));

    await waitFor(() => expect(api.uploadVersion).toHaveBeenCalledOnce());
    const options = api.uploadVersion.mock.calls[0][0];
    expect(options.targetAssetId).toBe(asset.id);
    expect(options.profileVersion).toBe(version.profile_version);
    expect(options.file).toBeInstanceOf(File);
    expect(options.file.name).toBe("README.md");
    expect(options.file.type).toBe("text/markdown");
    expect(await options.file.text()).toBe("# Uploaded update");
    expect(api.setCurrent).toHaveBeenCalledWith(
      { asset_id: asset.id, version_id: "version-2" },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("does not create a duplicate version when setting current fails after creation", async () => {
    api.setCurrent.mockRejectedValueOnce(new Error("switch failed"));
    const onEditingChange = vi.fn();
    const source: AssetMarkdownSource = {
      kind: "canonical",
      content: "# Original",
      contentKey: "text",
      canonicalContent: version.content!,
      profileVersion: version.profile_version,
    };
    renderWorkspace(source, { onEditingChange });

    fireEvent.change(await screen.findByLabelText("mock-markdown-editor"), { target: { value: "# Updated" } });
    fireEvent.click(screen.getByRole("button", { name: "Save as new version" }));

    await waitFor(() => expect(onEditingChange).toHaveBeenCalledWith(false));
    expect(api.createVersion).toHaveBeenCalledOnce();
    expect(api.setCurrent).toHaveBeenCalledOnce();
    expect(await screen.findByText("New version created")).toBeInTheDocument();
  });
});

function renderWorkspace(
  source: AssetMarkdownSource,
  overrides: Partial<React.ComponentProps<typeof AssetMarkdownWorkspace>> = {},
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TooltipProvider>
          <AssetMarkdownWorkspace
            detail={detail}
            source={source}
            canReadContent
            canReadRepresentations
            canUpdate
            canUpload={false}
            editing
            onEditingChange={() => undefined}
            onDirtyChange={() => undefined}
            onRequestExit={() => undefined}
            {...overrides}
          />
        </TooltipProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

function uploadResponse(): CompleteAssetUploadResponse {
  return {
    upload: {
      id: "upload-1",
      client_upload_key: "client-1",
      file_name: "README.md",
      size_bytes: 16,
      sha256: "a".repeat(64),
      mime_type: "text/markdown",
      target_asset_id: asset.id,
      upload_mode: "single",
      chunk_size_bytes: 0,
      uploaded_parts: [],
      status: "completed",
      resource_version: 1,
      created_at: "2026-07-29T00:00:00Z",
      updated_at: "2026-07-29T00:00:00Z",
    },
    asset: { ...asset, current_version_id: createdVersion.id },
    asset_version: createdVersion,
    original_representation: { ...originalRepresentation, id: "representation-2", asset_version_id: createdVersion.id },
    deduplicated: false,
  };
}
