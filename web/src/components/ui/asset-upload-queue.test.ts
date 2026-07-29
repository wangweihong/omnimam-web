import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashFile, uploadAssetFileVersion } from "./asset-upload-queue";

const api = vi.hoisted(() => ({
  cancel: vi.fn(),
  complete: vi.fn(),
  create: vi.fn(),
  upload: vi.fn(),
}));

vi.mock("../../shared/api/generated/asset-library-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../shared/api/generated/asset-library-client")>(),
  cancel_asset_upload: api.cancel,
  complete_asset_upload: api.complete,
  create_asset_uploads: api.create,
  upload_asset_content: api.upload,
}));

beforeEach(() => {
  vi.clearAllMocks();
  api.create.mockResolvedValue({
    total: 1,
    success: 1,
    fail: 0,
    results: [{
      client_upload_key: "generated",
      deduplicated: false,
      upload: uploadSession(),
    }],
  });
  api.upload.mockResolvedValue({ ...uploadSession(), status: "uploading" });
  api.complete.mockResolvedValue({
    upload: { ...uploadSession(), status: "completed" },
    asset: { id: "asset-1" },
    asset_version: { id: "version-2" },
    original_representation: { id: "representation-2" },
    deduplicated: false,
  });
});

describe("hashFile", () => {
  it("computes an incremental SHA256 digest and reports completion", async () => {
    const progress = vi.fn();
    const digest = await hashFile(new File(["abc"], "sample.txt", { type: "text/plain" }), progress);

    expect(digest).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(progress).toHaveBeenLastCalledWith(1);
  });

  it("uploads an in-memory file as a new version of the target asset", async () => {
    api.create.mockImplementation(async (request) => ({
      total: 1,
      success: 1,
      fail: 0,
      results: [{
        client_upload_key: request.items[0].client_upload_key,
        deduplicated: false,
        upload: { ...uploadSession(), client_upload_key: request.items[0].client_upload_key },
      }],
    }));
    const progress = vi.fn();
    const file = new File(["# Updated"], "README.md", { type: "text/markdown" });

    const result = await uploadAssetFileVersion({
      file,
      targetAssetId: "asset-1",
      profileVersion: "default-v1",
      onProgress: progress,
    });

    expect(api.create).toHaveBeenCalledWith({
      items: [expect.objectContaining({
        file_name: "README.md",
        mime_type: "text/markdown",
        target_asset_id: "asset-1",
        profile_version: "default-v1",
        sha256: "11c312c1fb4c1c36e4355927a57f805c017794d05e93bd47561f357ae0203ad9",
      })],
    });
    expect(api.upload).toHaveBeenCalledWith(
      { upload_id: "upload-1" },
      file,
      expect.objectContaining({ signal: undefined }),
    );
    expect(api.complete).toHaveBeenCalledWith(
      { upload_id: "upload-1" },
      { sha256: "11c312c1fb4c1c36e4355927a57f805c017794d05e93bd47561f357ae0203ad9", parts: undefined },
      expect.objectContaining({ signal: undefined }),
    );
    expect(progress).toHaveBeenLastCalledWith(96);
    expect(result.asset_version.id).toBe("version-2");
  });
});

function uploadSession() {
  return {
    id: "upload-1",
    client_upload_key: "generated",
    file_name: "README.md",
    size_bytes: 9,
    sha256: "11c312c1fb4c1c36e4355927a57f805c017794d05e93bd47561f357ae0203ad9",
    mime_type: "text/markdown",
    target_asset_id: "asset-1",
    upload_mode: "single" as const,
    chunk_size_bytes: 0,
    uploaded_parts: [],
    status: "initialized" as const,
    resource_version: 1,
    created_at: "2026-07-29T00:00:00Z",
    updated_at: "2026-07-29T00:00:00Z",
  };
}
