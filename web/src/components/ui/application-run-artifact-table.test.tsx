import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import type { ApplicationArtifactRef } from "../../shared/api/generated/application-platform-client";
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

describe("ApplicationRunArtifactTable", () => {
  it("renders the embedded projection without requiring an Artifact detail fact", () => {
    render(
      <MemoryRouter>
        <ApplicationRunArtifactTable refs={[ref]} />
      </MemoryRouter>
    );

    expect(screen.getByText("processing")).toBeInTheDocument();
    expect(screen.getByText("pending")).toBeInTheDocument();
    expect(screen.getByText("image")).toBeInTheDocument();
    expect(screen.getByText("Artifact v2")).toBeInTheDocument();
  });
});
