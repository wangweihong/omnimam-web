import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../shared/api/client";
import { ToastProvider } from "../components/ToastViewport";
import { PlatformAuthConfigPage } from "./PlatformManagement";
import type { SystemAuthConfig } from "../shared/api/generated/platform-management-client";

const api = vi.hoisted(() => ({
  get_platform_auth_config: vi.fn(),
  replace_platform_auth_config: vi.fn(),
}));

vi.mock("../shared/api/generated/platform-management-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/platform-management-client")>(),
  get_platform_auth_config: api.get_platform_auth_config,
  replace_platform_auth_config: api.replace_platform_auth_config,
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
