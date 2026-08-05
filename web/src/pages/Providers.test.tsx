import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { Provider, ProviderModel, UserModelProviderType } from "@omnimam/shared";
import { ToastProvider } from "../components/ToastViewport";
import { useWorkspaceHeaderState, WorkspaceHeaderProvider } from "../components/WorkspaceHeaderContext";
import { TooltipProvider } from "../components/ui/tooltip";
import { Providers } from "./Providers";

const api = vi.hoisted(() => ({
  getSystemLLMConfig: vi.fn(),
  listProviderModels: vi.fn(),
  listProviders: vi.fn(),
  listUserModelProviderTypes: vi.fn()
}));

vi.mock("@omnimam/shared", async (importOriginal) => ({
  ...await importOriginal<typeof import("@omnimam/shared")>(),
  getSystemLLMConfig: api.getSystemLLMConfig,
  listProviderModels: api.listProviderModels,
  listProviders: api.listProviders,
  listUserModelProviderTypes: api.listUserModelProviderTypes
}));

const providers: Provider[] = [
  {
    id: "provider-alpha",
    name: "Alpha Provider",
    type: "openai-compatible",
    base_url: "https://alpha.example.com",
    auth_type: "api_key",
    credential_ref: "alpha-key",
    enabled: true
  },
  {
    id: "provider-beta",
    name: "Beta Provider",
    type: "openai-compatible",
    base_url: "https://beta.example.com",
    auth_type: "api_key",
    credential_ref: "beta-key",
    enabled: false
  }
];

const providerType: UserModelProviderType = {
  id: "openai-compatible",
  display_name: "OpenAI Compatible",
  authentication_types: ["api_key"],
  configuration_schema: {},
  supports_model_discovery: true,
  supports_model_probe: true
};

const modelsByProvider: Record<string, ProviderModel[]> = {
  "provider-alpha": [{
    id: "model-alpha",
    name: "Alpha Chat",
    provider_id: "provider-alpha",
    model: "alpha-chat",
    group_name: "chat",
    model_types: ["reasoning"],
    capabilities: ["tool"],
    health_status: "healthy",
    executable: true,
    enabled: true
  }],
  "provider-beta": [{
    id: "model-beta",
    name: "Beta Vision",
    provider_id: "provider-beta",
    model: "beta-vision",
    group_name: "vision",
    model_types: ["vision"],
    capabilities: [],
    health_status: "unknown",
    executable: false,
    enabled: true
  }]
};

function renderProviders(canWrite = true) {
  return render(
    <ToastProvider>
      <TooltipProvider>
        <WorkspaceHeaderProvider>
          <Providers canWrite={canWrite} />
          <HeaderProbe />
        </WorkspaceHeaderProvider>
      </TooltipProvider>
    </ToastProvider>
  );
}

function HeaderProbe() {
  const header = useWorkspaceHeaderState();
  return <h1>{header?.title}</h1>;
}

describe("Providers", () => {
  beforeEach(async () => {
    api.getSystemLLMConfig.mockReset();
    api.listProviderModels.mockReset();
    api.listProviders.mockReset();
    api.listUserModelProviderTypes.mockReset();
    api.getSystemLLMConfig.mockResolvedValue({ configs: [] });
    api.listProviderModels.mockImplementation(async (providerID: string) => ({ models: modelsByProvider[providerID] || [] }));
    api.listProviders.mockResolvedValue({ providers });
    api.listUserModelProviderTypes.mockResolvedValue({ items: [providerType] });
    await setLanguagePreference("en-US");
  });

  afterEach(() => {
    cleanup();
  });

  it("renders providers and models through the shared tables", async () => {
    renderProviders();

    expect(await screen.findByRole("heading", { level: 1, name: "User Model / Model Provider" })).toBeInTheDocument();
    const providerTable = await screen.findByRole("table", { name: "Model Provider" });
    expect(within(providerTable).getByRole("columnheader", { name: "Name" })).toBeInTheDocument();
    expect(within(providerTable).getByRole("columnheader", { name: "Type" })).toBeInTheDocument();
    expect(within(providerTable).getByRole("columnheader", { name: "API Address" })).toBeInTheDocument();
    expect(within(providerTable).getByRole("row", { name: "Alpha Provider" })).toBeInTheDocument();
    const modelTable = await screen.findByRole("table", { name: "Model" });
    expect(within(modelTable).getByRole("columnheader", { name: "Model Name" })).toBeInTheDocument();
    expect(within(modelTable).getByRole("columnheader", { name: "Model ID" })).toBeInTheDocument();
    expect(within(modelTable).getByRole("columnheader", { name: "Group Name" })).toBeInTheDocument();
    expect(await screen.findByText("Alpha Chat")).toBeInTheDocument();
  });

  it("updates the hierarchical page title for the active section", async () => {
    renderProviders();

    expect(await screen.findByRole("heading", { level: 1, name: "User Model / Model Provider" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Default Model" }), { key: "Enter" });
    expect(await screen.findByRole("heading", { level: 1, name: "User Model / Default Model" })).toBeInTheDocument();
  });

  it("loads the selected provider model table from a provider row", async () => {
    renderProviders();

    fireEvent.click(await screen.findByRole("row", { name: "Beta Provider" }));

    await waitFor(() => expect(api.listProviderModels).toHaveBeenCalledWith("provider-beta"));
    expect(await screen.findByText("Beta Vision")).toBeInTheDocument();
    expect(screen.queryByText("Alpha Chat")).not.toBeInTheDocument();
  });

  it("applies provider search only when the search form is submitted", async () => {
    renderProviders();

    const providerTable = await screen.findByRole("table", { name: "Model Provider" });
    const search = screen.getByRole("searchbox", { name: "Search Model Provider..." });
    fireEvent.change(search, { target: { value: "Beta" } });
    expect(within(providerTable).getByRole("row", { name: "Alpha Provider" })).toBeInTheDocument();

    fireEvent.submit(search.closest("form")!);

    await waitFor(() => expect(within(providerTable).queryByRole("row", { name: "Alpha Provider" })).not.toBeInTheDocument());
    expect(within(providerTable).getByRole("row", { name: "Beta Provider" })).toBeInTheDocument();
  });

  it("shows write actions only with permission and opens the shadcn add-provider dialog", async () => {
    const readOnly = renderProviders(false);
    await screen.findByRole("table", { name: "Model Provider" });
    expect(screen.queryByRole("button", { name: "Add Provider" })).not.toBeInTheDocument();
    readOnly.unmount();

    renderProviders(true);
    fireEvent.click(await screen.findByRole("button", { name: "Add Provider" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Add Model Provider" })).toBeInTheDocument();
    expect(within(dialog).getByRole("textbox", { name: /Model Provider Name/ })).toBeInTheDocument();
  });
});
