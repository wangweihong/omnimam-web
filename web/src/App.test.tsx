import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getMe, listGitLabRepositories } = vi.hoisted(() => ({ getMe: vi.fn(), listGitLabRepositories: vi.fn() }));

vi.mock("@omnimam/shared", async () => {
  const actual = await vi.importActual<typeof import("@omnimam/shared")>("@omnimam/shared");
  return { ...actual, getMe };
});

vi.mock("./shared/api/generated/gitlab-client", async () => {
  const actual = await vi.importActual<typeof import("./shared/api/generated/gitlab-client")>("./shared/api/generated/gitlab-client");
  return { ...actual, list_gitlab_servers: listGitLabRepositories };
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
      permissions: ["agent.read", "appstudio.application.read", "infra.runtime.read", "platform.overview.read"],
      feature_flags: {},
    });
    listGitLabRepositories.mockReset().mockResolvedValue({ total: 0, items: [] });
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

    expect(await screen.findByRole("img", { name: "OmniMAM Creative Intelligence Studio" })).toBeInTheDocument();
    const navigation = await screen.findByRole("navigation", { name: "主导航" });
    expect(within(navigation).getByRole("link", { name: /AppStudio/ })).toHaveAttribute("href", "/studio/appstudio");
    expect(within(navigation).getByRole("link", { name: /智能体/ })).toHaveAttribute("href", "/studio/agents");
    expect(within(navigation).queryByText("生成式应用工作台")).not.toBeInTheDocument();
    expect(within(navigation).queryByRole("link", { name: /基础设施/ })).not.toBeInTheDocument();
  });

  it("shows latest and all-project entries in the AppStudio domain navigation", async () => {
    renderApp("/studio/appstudio");

    const navigation = await screen.findByRole("navigation", { name: "主导航" });
    expect(within(navigation).getByRole("link", { name: /应用项目/ })).toHaveAttribute("href", "/studio/appstudio");
    expect(within(navigation).getByRole("link", { name: /全部项目/ })).toHaveAttribute("href", "/studio/appstudio/projects");
    await waitFor(() => expect(document.querySelector(".workspace-title")).toHaveTextContent("AppStudio / 应用项目"));
  });

  it("shows Infrastructure inside Platform Management", async () => {
    renderApp("/platform/overview");

    const navigation = await screen.findByRole("navigation", { name: "主导航" });
    expect(within(navigation).getByText("领域导航")).toBeInTheDocument();
    expect(within(navigation).getByRole("link", { name: /基础设施/ })).toHaveAttribute("href", "/platform/infrastructure");
  });

  it("uses released User Model permissions for navigation and write actions", async () => {
    getMe.mockResolvedValue({
      user: { id: "user-1", name: "模型测试" },
      roles: [],
      permissions: ["MODEL_CONFIG_READ", "MODEL_CONFIG_WRITE"],
      feature_flags: {},
    });

    renderApp("/providers");

    const navigation = await screen.findByRole("navigation", { name: "主导航" });
    expect(within(navigation).getByRole("link", { name: /模型管理/ })).toHaveAttribute("href", "/providers");
    expect(await screen.findByRole("button", { name: "添加提供商" })).toBeInTheDocument();
  });

  it.each([
    "/platform/overview",
    "/platform/code-repositories",
    "/platform/auth-config",
    "/platform/audit-logs",
  ])("redirects an unauthorized platform route %s to the dashboard", async (path) => {
    getMe.mockResolvedValue({
      user: { id: "user-1", name: "普通用户" },
      roles: [],
      permissions: [],
      feature_flags: {},
    });

    renderApp(path);

    expect(await screen.findByRole("heading", { level: 1, name: "从素材出发，组织你的全部创作能力。" })).toBeInTheDocument();
  });

  it("shows one code repository entry for GitLab administrators", async () => {
    getMe.mockResolvedValue({
      user: { id: "user-1", name: "代码仓库管理员" },
      roles: ["ADMIN"],
      permissions: ["gitlab.server.read", "gitlab.server.manage", "gitlab.project.read", "gitlab.project.manage"],
      feature_flags: {},
    });

    renderApp("/platform/code-repositories");

    const navigation = await screen.findByRole("navigation", { name: "主导航" });
    expect(within(navigation).getByText("领域导航")).toBeInTheDocument();
    const links = within(navigation).getAllByRole("link", { name: /代码仓库/ });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute("href", "/platform/code-repositories");
    expect(within(navigation).queryByRole("link", { name: /^项目$/ })).not.toBeInTheDocument();
  });

  it.each([
    ["/identity/service-accounts", "身份与访问 / 服务账号"],
    ["/identity/registration-applications", "身份与访问 / 注册申请"],
  ])("localizes the identity workspace title for %s", async (path, expected) => {
    getMe.mockResolvedValue({
      user: { id: "user-1", name: "身份管理员" },
      roles: ["ADMIN"],
      permissions: ["identity.service_account.read", "identity.registration.review"],
      feature_flags: {},
    });

    renderApp(path);

    await waitFor(() => expect(document.querySelector(".workspace-title")).toHaveTextContent(expected));
  });

  it("does not render a placeholder global create action", async () => {
    renderApp();

    await screen.findByRole("navigation", { name: "主导航" });
    expect(screen.queryByRole("button", { name: /^新建$/ })).not.toBeInTheDocument();
  });
});
