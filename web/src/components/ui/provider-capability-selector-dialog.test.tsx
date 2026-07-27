import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { ProviderCapability } from "@/shared/api/generated/application-platform-client";
import { TooltipProvider } from "./tooltip";
import { ProviderCapabilitySelectorDialog } from "./provider-capability-selector-dialog";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
}));

vi.mock("@/shared/api/generated/application-platform-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/application-platform-client")>(),
  list_provider_capabilities: mocks.list,
}));

describe("ProviderCapabilitySelectorDialog", () => {
  afterEach(cleanup);

  beforeEach(async () => {
    await setLanguagePreference("en-US");
    mocks.list.mockReset();
    mocks.list.mockResolvedValue({ total: 2, registry_status: "ready", items: [manualCapability, systemCapability] });
  });

  it("includes the required immutable runtime capability during engine creation", async () => {
    const onConfirm = vi.fn();
    renderDialog({ includeSystemManaged: true, onConfirm });

    expect(await screen.findByText("Manual capability")).toBeInTheDocument();
    expect(screen.getByText("System runtime")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Select engine capability System runtime" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm selection" }));

    expect(onConfirm).toHaveBeenCalledWith(systemCapability);
  });

  it("excludes system-managed runtime capabilities from the manual binding selector", async () => {
    renderDialog({ includeSystemManaged: false, onConfirm: vi.fn() });

    expect(await screen.findByText("Manual capability")).toBeInTheDocument();
    expect(screen.queryByText("System runtime")).not.toBeInTheDocument();
  });
});

function renderDialog({ includeSystemManaged, onConfirm }: { includeSystemManaged: boolean; onConfirm: (capability: ProviderCapability) => void }) {
  return render(
    <TooltipProvider>
      <ProviderCapabilitySelectorDialog
        engineTypeID="engine-type"
        includeSystemManaged={includeSystemManaged}
        onCancel={() => undefined}
        onConfirm={onConfirm}
      />
    </TooltipProvider>,
  );
}

const sharedCapability = {
  schema_version: "1.0",
  origin: "builtin" as const,
  application_engine_type_id: "engine-type",
  revision: "1",
  enabled: true,
  provider: {},
  sources: [],
  models: [],
  operations: [],
  variants: [],
  availability: "available" as const,
  loaded_at: "2026-07-26T00:00:00Z",
};

const manualCapability: ProviderCapability = {
  ...sharedCapability,
  id: "manual",
  name: "Manual capability",
  kind: "catalog",
  binding_policy: "manual",
};

const systemCapability: ProviderCapability = {
  ...sharedCapability,
  id: "system",
  name: "System runtime",
  kind: "engine_binding",
  binding_policy: "required_immutable",
};
