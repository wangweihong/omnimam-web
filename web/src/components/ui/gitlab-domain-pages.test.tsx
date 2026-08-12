import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ToastViewport";
import { i18n } from "@/i18n";
import type { GitLabProject, GitLabServer } from "@/shared/api/generated/gitlab-client";
import { GitLabRepositoryPage, type GitLabPermissions } from "./gitlab-domain-pages";
import { TooltipProvider } from "./tooltip";

const api = vi.hoisted(() => ({
  listRepositories: vi.fn(),
  createRepository: vi.fn(),
  getRepository: vi.fn(),
  updateRepository: vi.fn(),
  deleteRepository: vi.fn(),
  testRepository: vi.fn(),
  listProjects: vi.fn(),
  createProject: vi.fn(),
  deleteProject: vi.fn(),
}));

vi.mock("@/shared/api/generated/gitlab-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/gitlab-client")>(),
  list_gitlab_servers: api.listRepositories,
  create_gitlab_server: api.createRepository,
  get_gitlab_server: api.getRepository,
  update_gitlab_server: api.updateRepository,
  delete_gitlab_server: api.deleteRepository,
  test_gitlab_server: api.testRepository,
  list_gitlab_projects: api.listProjects,
  create_gitlab_project: api.createProject,
  delete_gitlab_project: api.deleteProject,
}));

const permissions: GitLabPermissions = {
  canReadRepositories: true,
  canManageRepositories: true,
  canReadProjects: true,
  canManageProjects: true,
};

const repository: GitLabServer = {
  id: "repository-1",
  name: "生产 GitLab",
  api_url: "https://gitlab.example.com/api/v4",
  external_url: "https://gitlab.example.com",
  namespace_path: "omnimam",
  status: "READY",
  is_appstudio_default: false,
  last_checked_at: "2026-08-11T06:32:00Z",
  created_at: "2026-08-11T05:00:00Z",
  updated_at: "2026-08-11T06:32:00Z",
  resource_version: 1,
};

const project: GitLabProject = {
  id: "project-1",
  gitlab_server_id: repository.id,
  external_project_id: 101,
  name: "media-worker",
  path: "media-worker",
  path_with_namespace: "omnimam/media-worker",
  web_url: "https://gitlab.example.com/omnimam/media-worker",
  http_url_to_repo: "https://gitlab.example.com/omnimam/media-worker.git",
  default_branch: "main",
  created_at: "2026-08-11T05:10:00Z",
  updated_at: "2026-08-11T06:20:00Z",
  resource_version: 1,
};

function Providers({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}><TooltipProvider><ToastProvider>{children}</ToastProvider></TooltipProvider></QueryClientProvider>;
}

function renderPage(path = "/platform/code-repositories") {
  return render(<MemoryRouter initialEntries={[path]}><Providers><Routes><Route path="/platform/code-repositories" element={<GitLabRepositoryPage permissions={permissions} />} /><Route path="/platform/code-repositories/:repositoryId" element={<GitLabRepositoryPage permissions={permissions} />} /></Routes></Providers></MemoryRouter>);
}

describe("GitLabRepositoryPage", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("zh-CN");
    Object.values(api).forEach((mock) => mock.mockReset());
    api.listRepositories.mockResolvedValue({ total: 1, items: [repository] });
    api.getRepository.mockResolvedValue(repository);
    api.listProjects.mockResolvedValue({ total: 1, items: [project] });
    api.createRepository.mockResolvedValue(repository);
  });

  afterEach(cleanup);

  it("renders the single code repository management list", async () => {
    renderPage();

    expect(await screen.findByRole("heading", { level: 1, name: "代码仓库" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "代码仓库" });
    expect(await within(table).findByText("生产 GitLab")).toBeInTheDocument();
    expect(within(table).getByText("omnimam")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "项目" })).not.toBeInTheDocument();
    expect(api.listRepositories).toHaveBeenCalledWith({ page_num: 0, page_size: 20, keyword: undefined, status: undefined });
  });

  it("shows and updates the READY AppStudio default repository", async () => {
    api.updateRepository.mockResolvedValue({ ...repository, is_appstudio_default: true, resource_version: 2 });
    renderPage();

    expect(await screen.findByRole("columnheader", { name: "AppStudio 默认" })).toBeInTheDocument();
    await screen.findByText("生产 GitLab");
    fireEvent.click(screen.getByRole("button", { name: "设为 AppStudio 默认" }));
    await waitFor(() => expect(api.updateRepository).toHaveBeenCalledWith(
      { server_id: repository.id },
      { is_appstudio_default: true, resource_version: repository.resource_version },
    ));
  });

  it("opens repository projects from the repository row", async () => {
    renderPage();

    fireEvent.click(await screen.findByRole("row", { name: "生产 GitLab" }));

    expect(await screen.findByRole("heading", { level: 1, name: "生产 GitLab" })).toBeInTheDocument();
    expect(screen.getByText("media-worker")).toBeInTheDocument();
    expect(screen.getByText("omnimam/media-worker")).toBeInTheDocument();
    expect(api.getRepository).toHaveBeenCalledWith({ server_id: repository.id });
    expect(api.listProjects).toHaveBeenCalledWith({ page_num: 0, page_size: 20, keyword: undefined, gitlab_server_id: repository.id });
  });

  it("sends the PAT only in the create request", async () => {
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "新建代码仓库" }));
    fireEvent.change(screen.getByPlaceholderText("例如：生产 GitLab"), { target: { value: "测试 GitLab" } });
    fireEvent.change(screen.getByPlaceholderText("例如：omnimam"), { target: { value: "sandbox" } });
    fireEvent.change(screen.getByPlaceholderText("https://gitlab.example.com/api/v4"), { target: { value: "https://gitlab-test.example.com/api/v4" } });
    fireEvent.change(screen.getByPlaceholderText("https://gitlab.example.com"), { target: { value: "https://gitlab-test.example.com" } });
    fireEvent.change(screen.getByLabelText(/Personal Access Token/), { target: { value: "glpat-secret" } });
    fireEvent.click(screen.getByRole("button", { name: "新建代码仓库" }));

    await waitFor(() => expect(api.createRepository).toHaveBeenCalledWith({
      name: "测试 GitLab",
      description: undefined,
      api_url: "https://gitlab-test.example.com/api/v4",
      external_url: "https://gitlab-test.example.com",
      namespace_path: "sandbox",
      credential: "glpat-secret",
    }));
    expect(JSON.stringify(repository)).not.toContain("credential");
  });
});
