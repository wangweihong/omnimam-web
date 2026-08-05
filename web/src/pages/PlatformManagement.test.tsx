import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../shared/api/client";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { PlatformAuditLogsPage, PlatformAuthConfigPage } from "./PlatformManagement";
import type { SystemAuthConfig } from "../shared/api/generated/platform-management-client";

const api = vi.hoisted(() => ({
  get_platform_auth_config: vi.fn(),
  replace_platform_auth_config: vi.fn(),
  list_platform_audit_logs: vi.fn(),
  get_platform_audit_log: vi.fn(),
}));

vi.mock("../shared/api/generated/platform-management-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/platform-management-client")>(),
  get_platform_auth_config: api.get_platform_auth_config,
  replace_platform_auth_config: api.replace_platform_auth_config,
  list_platform_audit_logs: api.list_platform_audit_logs,
  get_platform_audit_log: api.get_platform_audit_log,
}));

const initialConfig: SystemAuthConfig = {
  id: "default",
  registration_mode: "ADMIN_APPROVAL",
  allow_registration: true,
  password_policy: {
    min_length: 12,
    max_length: 128,
    require_uppercase: true,
    require_lowercase: true,
    require_digit: true,
    require_special_character: true,
    disallow_username: true,
  },
  password_hash_policy: {
    algorithm: "ARGON2ID",
    version: 19,
    memory_kib: 65536,
    iterations: 3,
    parallelism: 1,
    output_bytes: 32,
    salt_bytes: 16,
  },
  login_failure_policy: {
    max_failed_attempts: 5,
    failure_window_seconds: 900,
    lockout_duration_seconds: 900,
  },
  online_presence_window_seconds: 300,
  access_token_lifetime: 3600,
  refresh_token_lifetime: 2592000,
  resource_version: 7,
  updated_at: "2026-08-03T00:00:00Z",
};

describe("PlatformAuthConfigPage", () => {
  beforeEach(() => {
    api.get_platform_auth_config.mockReset();
    api.replace_platform_auth_config.mockReset();
    api.get_platform_auth_config.mockResolvedValue(initialConfig);
    api.replace_platform_auth_config.mockResolvedValue({ ...initialConfig, resource_version: 8 });
  });

  it("submits the complete mutable configuration without read-only fields", async () => {
    const { container } = render(<ToastProvider><PlatformAuthConfigPage canManage /></ToastProvider>);

    await waitFor(() => expect(container.querySelector('input[name="password_policy.min_length"]')).toHaveValue(12));
    fireEvent.click(container.querySelector('button[type="submit"]')!);

    await waitFor(() => expect(api.replace_platform_auth_config).toHaveBeenCalledWith({
      registration_mode: "ADMIN_APPROVAL",
      password_policy: initialConfig.password_policy,
      login_failure_policy: initialConfig.login_failure_policy,
      online_presence_window_seconds: 300,
      access_token_lifetime: 3600,
      refresh_token_lifetime: 2592000,
      resource_version: 7,
    }));
  });

  it("clamps each edited numeric field to its own maximum", async () => {
    const { container } = render(<ToastProvider><PlatformAuthConfigPage canManage /></ToastProvider>);

    await waitFor(() => expect(container.querySelector('input[name="online_presence_window_seconds"]')).toHaveValue(300));
    const cases = [
      ["password_policy.min_length", "65", 64],
      ["password_policy.max_length", "257", 256],
      ["login_failure_policy.max_failed_attempts", "21", 20],
      ["login_failure_policy.failure_window_seconds", "86401", 86400],
      ["login_failure_policy.lockout_duration_seconds", "86401", 86400],
      ["online_presence_window_seconds", "30000", 3600],
      ["access_token_lifetime", "90000", 86400],
      ["refresh_token_lifetime", "31536001", 31536000],
    ] as const;

    cases.forEach(([name, entered, maximum]) => {
      const input = container.querySelector(`input[name="${name}"]`) as HTMLInputElement;
      fireEvent.change(input, { target: { value: entered } });
      expect(input).toHaveValue(maximum);
      expect(input).toHaveAttribute("max", String(maximum));
    });
  });

  it("shows the exact allowed range with a visible accessible error", async () => {
    const { container } = render(<ToastProvider><PlatformAuthConfigPage canManage /></ToastProvider>);

    await waitFor(() => expect(container.querySelector('input[name="online_presence_window_seconds"]')).toHaveValue(300));
    const input = container.querySelector('input[name="online_presence_window_seconds"]') as HTMLInputElement;
    fireEvent.change(input, { target: { value: "29" } });
    fireEvent.click(container.querySelector('button[type="submit"]')!);

    const error = await waitFor(() => {
      expect(input).toHaveAttribute("aria-invalid", "true");
      return input.parentElement?.querySelector('[role="alert"]');
    });
    expect(error).toHaveTextContent(/30.*3600/);
    expect(input.parentElement).toHaveTextContent(/30.*3600/);
    expect(input).toHaveAttribute("aria-describedby", expect.stringContaining("online_presence_window_seconds-error"));
  });

  it("preserves edits and retries a version conflict with the latest resource version", async () => {
    const latestConfig = { ...initialConfig, password_policy: { ...initialConfig.password_policy, min_length: 20 }, resource_version: 8 };
    api.get_platform_auth_config.mockResolvedValueOnce(initialConfig).mockResolvedValueOnce(latestConfig);
    api.replace_platform_auth_config
      .mockRejectedValueOnce(new ApiError(409, { code: "ERR_PLATFORM_AUTH_CONFIG_VERSION_CONFLICT", message: "conflict" }))
      .mockImplementationOnce(async (body) => ({ ...initialConfig, ...body, resource_version: 9 }));
    const { container, getByRole } = render(<ToastProvider><PlatformAuthConfigPage canManage /></ToastProvider>);

    await waitFor(() => expect(container.querySelector('input[name="password_policy.min_length"]')).toBeInTheDocument());
    const minLength = container.querySelector('input[name="password_policy.min_length"]') as HTMLInputElement;
    fireEvent.change(minLength, { target: { value: "13" } });
    fireEvent.click(container.querySelector('button[type="submit"]')!);

    await waitFor(() => expect(getByRole("alert")).toBeInTheDocument());
    expect(minLength).toHaveValue(13);
    await waitFor(() => expect(api.get_platform_auth_config).toHaveBeenCalledTimes(2));

    fireEvent.click(container.querySelector('button[type="submit"]')!);
    await waitFor(() => expect(api.replace_platform_auth_config).toHaveBeenCalledTimes(2));
    expect(api.replace_platform_auth_config.mock.calls[1][0]).toMatchObject({
      password_policy: { min_length: 13 },
      resource_version: 8,
    });
  });
});

describe("PlatformAuditLogsPage", () => {
  beforeEach(() => {
    api.list_platform_audit_logs.mockReset();
    api.get_platform_audit_log.mockReset();
    api.list_platform_audit_logs.mockResolvedValue({ total: 0, items: [] });
  });

  it("submits the search text through the SSOT keyword query", async () => {
    const { getByRole } = render(<ToastProvider><TooltipProvider><PlatformAuditLogsPage /></TooltipProvider></ToastProvider>);

    await waitFor(() => expect(api.list_platform_audit_logs).toHaveBeenCalledTimes(1));
    api.list_platform_audit_logs.mockClear();
    const search = getByRole("searchbox");
    fireEvent.change(search, { target: { value: "request-42" } });
    fireEvent.submit(search.closest("form")!);

    await waitFor(() => expect(api.list_platform_audit_logs).toHaveBeenCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: "request-42",
      result: undefined,
    }));
  });
});
