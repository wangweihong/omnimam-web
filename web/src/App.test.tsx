import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getMe } = vi.hoisted(() => ({ getMe: vi.fn() }));

vi.mock("@omnimam/shared", async () => {
  const actual = await vi.importActual<typeof import("@omnimam/shared")>("@omnimam/shared");
  return { ...actual, getMe };
});

import { App } from "./App";
import { ThemeProvider } from "./components/theme-provider";
import { ToastProvider } from "./components/ToastViewport";
import { TooltipProvider } from "./components/ui";
import { i18nReady, setLanguagePreference } from "./i18n";
import { LanguageProvider } from "./i18n/LanguageProvider";
import { ApiError } from "./shared/api/client";

afterEach(() => {
  cleanup();
  window.localStorage.removeItem("omnimam-auth-session");
  window.sessionStorage.removeItem("omnimam-auth-session");
});

function renderApp(initialEntry = "/dashboard") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="app-test-theme">
        <LanguageProvider>
          <TooltipProvider>
            <ToastProvider>
              <MemoryRouter initialEntries={[initialEntry]}>
                <App />
              </MemoryRouter>
            </ToastProvider>
          </TooltipProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("AuthenticatedApp bootstrap error recovery", () => {
  beforeEach(async () => {
    await i18nReady;
    await setLanguagePreference("zh-CN");
    getMe.mockReset();
    window.sessionStorage.setItem("omnimam-auth-session", JSON.stringify({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresIn: 3600,
      remember: false,
    }));
    getMe.mockRejectedValue(new ApiError(502, {
      code: 502,
      message: "Bad Gateway",
      detail: "Bad Gateway",
      retryable: true,
    }));
  });

  afterEach(async () => {
    await setLanguagePreference("en-US");
  });

  it("clears the local session and returns to the login page", async () => {
    renderApp();

    expect(await screen.findByRole("button", { name: "返回登录页" })).toBeInTheDocument();
    expect(screen.getByText("HTTP 502 / code 502")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "返回登录页" }));

    await waitFor(() => expect(screen.getByRole("heading", { name: "登录 OmniMAM" })).toBeInTheDocument());
    expect(window.sessionStorage.getItem("omnimam-auth-session")).toBeNull();
    expect(window.localStorage.getItem("omnimam-auth-session")).toBeNull();
  });
});

describe("AuthenticatedApp primary navigation", () => {
  beforeEach(async () => {
    await i18nReady;
    await setLanguagePreference("zh-CN");
    getMe.mockReset().mockResolvedValue({
      user: { id: "user-1", name: "导航测试" },
      roles: [],
      permissions: ["agent.read", "appstudio.application.read", "agent.runtime_provider.admin", "platform.overview.read"],
      feature_flags: {},
    });
    window.sessionStorage.setItem("omnimam-auth-session", JSON.stringify({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresIn: 3600,
      remember: false,
    }));
  });

  afterEach(async () => {
    await setLanguagePreference("en-US");
  });

  it("promotes AppStudio and 智能体 to first-level navigation", async () => {
    renderApp();

    const navigation = await screen.findByRole("navigation", { name: "主导航" });
    expect(within(navigation).getByRole("link", { name: /AppStudio/ })).toHaveAttribute("href", "/studio/appstudio");
    expect(within(navigation).getByRole("link", { name: /智能体/ })).toHaveAttribute("href", "/studio/agents");
    expect(within(navigation).queryByText("生成式应用工作台")).not.toBeInTheDocument();
    expect(within(navigation).queryByRole("link", { name: /基础设施/ })).not.toBeInTheDocument();
  });

  it("shows Infrastructure inside Platform Management", async () => {
    renderApp("/platform/overview");

    const navigation = await screen.findByRole("navigation", { name: "主导航" });
    expect(within(navigation).getByText("领域导航")).toBeInTheDocument();
    expect(within(navigation).getByRole("link", { name: /基础设施/ })).toHaveAttribute("href", "/platform/infrastructure");
  });
});
