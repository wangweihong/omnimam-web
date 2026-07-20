import { describe, expect, it, vi } from "vitest";
import { hashFile } from "./asset-upload-queue";

describe("hashFile", () => {
  it("computes an incremental SHA256 digest and reports completion", async () => {
    const progress = vi.fn();
    const digest = await hashFile(new File(["abc"], "sample.txt", { type: "text/plain" }), progress);

    expect(digest).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(progress).toHaveBeenLastCalledWith(1);
  });
});
