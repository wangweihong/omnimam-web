import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { Artifact } from "@/shared/api/generated/asset-library-client";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { ArtifactsPage, type AssetPermissions } from "./Assets";

const api = vi.hoisted(() => ({
  getArtifact: vi.fn(),
  listArtifacts: vi.fn()
}));

vi.mock("@/shared/api/generated/asset-library-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/asset-library-client")>(),
  get_artifact: api.getArtifact,
  list_artifacts: api.listArtifacts
}));

const artifact: Artifact = {
  id: "artifact-1",
  owner_user_id: "user-1",
  producer_type: "application_run",
  producer_id: "run-1",
  producer_idempotency_key: "run-1:images:0",
  application_run_id: "run-1",
  output_key: "images",
  sequence: 0,
  artifact_type: "image",
  media_type: "image",
  processing_status: "ready",
  registration_status: "registered",
  save_policy: "auto_save",
  processing_profile_version: "default-v1",
  preview_available: true,
  resource_version: 2,
  created_at: "2026-07-28T10:40:18Z",
  updated_at: "2026-07-28T10:40:18Z"
};

const studioBuildArtifact: Artifact = {
  ...artifact,
  id: "artifact-build-1",
  producer_type: "studio_build",
  producer_id: "build-1",
  producer_idempotency_key: "build-1:package:0",
  producer: {
    type: "studio_build",
    id: "build-1",
    name: "Production bundle",
    status: "SUCCEEDED"
  },
  application_run_id: null,
  output_key: "package"
};

const permissions: AssetPermissions = {
  canCreate: false,
  canUpload: false,
  canUpdate: false,
  canDelete: false,
  canManageLabels: false,
  canReadArtifacts: true,
  canRegisterArtifacts: false,
  canDeleteArtifacts: false,
  canReadCollections: false,
  canManageCollections: false,
  canReadRepresentations: false,
  canReadContent: false,
  canReadReferences: false,
  canReadStorage: false
};

describe("ArtifactsPage", () => {
  beforeEach(async () => {
    api.getArtifact.mockReset();
    api.listArtifacts.mockReset();
    api.getArtifact.mockResolvedValue(artifact);
    api.listArtifacts.mockResolvedValue({ total: 1, items: [artifact] });
    await setLanguagePreference("en-US");
  });

  afterEach(async () => {
    cleanup();
    await setLanguagePreference("en-US");
  });

  it("loads the exact Artifact referenced by an internal keyword link", async () => {
    renderArtifactsPage("/assets/artifacts?keyword=artifact-1");

    await screen.findByText("artifact-1 · #0");

    expect(api.getArtifact).toHaveBeenCalledWith({ artifact_id: "artifact-1" });
    expect(api.listArtifacts).not.toHaveBeenCalled();
    expect(screen.getAllByText("Ready")).toHaveLength(2);
    expect(screen.getByText("Registered")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Processing" })).not.toBeInTheDocument();
  });

  it("keeps the paged list query for ordinary Task Artifacts navigation", async () => {
    renderArtifactsPage("/assets/artifacts");

    await waitFor(() => expect(api.listArtifacts).toHaveBeenCalledWith({
      page_num: 0,
      page_size: 20,
      processing_status: undefined,
      registration_status: undefined
    }));

    expect(api.getArtifact).not.toHaveBeenCalled();
    expect(screen.getByRole("combobox", { name: "Processing" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Registration" })).toBeInTheDocument();
  });

  it("shows the localized Studio build producer summary", async () => {
    api.listArtifacts.mockResolvedValue({ total: 1, items: [studioBuildArtifact] });
    renderArtifactsPage("/assets/artifacts");

    expect(await screen.findByText("Production bundle")).toBeInTheDocument();
    expect(screen.getByText("Studio build · Succeeded")).toBeInTheDocument();
  });
});

function renderArtifactsPage(initialEntry: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <ArtifactsPage permissions={permissions} />
          </MemoryRouter>
        </TooltipProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
