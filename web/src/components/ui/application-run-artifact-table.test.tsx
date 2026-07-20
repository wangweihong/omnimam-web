import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { ApplicationArtifactRef } from "../../shared/api/generated/application-platform-client";
import type { Artifact } from "../../shared/api/generated/asset-library-client";
import { ApplicationRunArtifactTable } from "./application-run-artifact-table";

const ref: ApplicationArtifactRef = {
  id: "projection-1",
  application_run_id: "run-1",
  artifact_id: "artifact-1",
  output_key: "preview",
  sequence: 0,
  media_type: "image",
  artifact_processing_status: "processing",
  artifact_registration_status: "pending",
  artifact_resource_version: 2,
  created_at: "2026-07-20T12:00:00Z",
  updated_at: "2026-07-20T12:00:01Z",
  resource_version: 3
};

const fact: Artifact = {
  id: "artifact-1",
  owner_user_id: "user-1",
  producer_type: "application_run",
  producer_id: "run-1",
  producer_idempotency_key: "run-1:preview:0",
  application_run_id: "run-1",
  output_key: "preview",
  sequence: 0,
  artifact_type: "image",
  media_type: "image",
  processing_status: "processing",
  registration_status: "pending",
  save_policy: "manual_save",
  processing_profile_version: "1",
  preview_available: true,
  preview_ref: "/api/v1/asset-representations/preview-1/content",
  resource_version: 4,
  created_at: "2026-07-20T12:00:00Z",
  updated_at: "2026-07-20T12:00:02Z"
};

describe("ApplicationRunArtifactTable", () => {
  it("renders independent processing and registration facts with a controlled preview", () => {
    render(
      <MemoryRouter>
        <ApplicationRunArtifactTable refs={[ref]} facts={new Map([[fact.id, fact]])} loadingIds={new Set()} errorIds={new Set()} />
      </MemoryRouter>
    );

    expect(screen.getByText("processing")).toBeInTheDocument();
    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByAltText("preview 预览")).toHaveAttribute("src", fact.preview_ref);
    expect(screen.getByText("Artifact v4")).toBeInTheDocument();
  });
});
