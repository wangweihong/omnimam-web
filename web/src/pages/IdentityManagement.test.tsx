import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  admin_register_start: vi.fn(),
  admin_register_finish: vi.fn(),
  approve_registration_application: vi.fn(),
  create_role: vi.fn(),
  create_service_account: vi.fn(),
  list_current_sessions: vi.fn(),
  list_permission_definitions: vi.fn(),
  list_registration_applications: vi.fn(),
  list_roles: vi.fn(),
  list_service_accounts: vi.fn(),
  list_users: vi.fn(),
  reject_registration_application: vi.fn(),
  replace_role_permissions: vi.fn(),
  rotate_service_account_credential: vi.fn(),
}));

const opaque = vi.hoisted(() => ({
  startRegistration: vi.fn(),
  finishRegistration: vi.fn(),
}));

vi.mock("../shared/api/generated/identity-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/identity-client")>(),
  ...api,
}));
vi.mock("../shared/auth/opaque", () => ({
  ...opaque,
  startLogin: vi.fn(),
  finishLogin: vi.fn(),
  clearState: vi.fn(),
}));

import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui";
import { i18nReady, setLanguagePreference } from "../i18n";
import type { PermissionDefinition, RegistrationApplication, Role, ServiceAccount, Session, User } from "../shared/api/generated/identity-client";
import { IdentityManagement, type IdentityPermissions } from "./IdentityManagement";

const permissions: IdentityPermissions = {
  canReadUsers: true,
  canManageUsers: true,
  canManageGroups: true,
  canManageRoles: true,
  canReadPermissions: true,
  canReadServiceAccounts: true,
  canManageServiceAccounts: true,
  canReviewRegistrations: true,
  canManageSessions: true,
};

const user: User = {
  id: "user-1",
  username: "review-user",
  display_name: "Review User",
  email: "review@example.com",
  status: "PENDING",
  first_login_required: false,
  security_version: 1,
  authorization_version: 1,
  created_at: "2026-08-03T00:00:00Z",
  updated_at: "2026-08-03T00:00:00Z",
};

const application: RegistrationApplication = {
  id: "registration-1",
  user,
  attempt_no: 1,
  status: "PENDING",
  submitted_at: "2026-08-03T00:00:00Z",
  created_at: "2026-08-03T00:00:00Z",
  updated_at: "2026-08-03T00:00:00Z",
};

const role: Role = {
  id: "role-1",
  code: "REVIEWER",
  name: "Reviewer",
  builtin: false,
  status: "ACTIVE",
  permission_codes: [],
  affected_user_count: 0,
  affected_service_account_count: 0,
  created_at: "2026-08-03T00:00:00Z",
  updated_at: "2026-08-03T00:00:00Z",
};

const serviceAccount: ServiceAccount = {
  id: "service-1",
  code: "WORKER_ONE",
  name: "Worker One",
  owner_type: "WORKER",
  owner: { owner_type: "WORKER", state: "AVAILABLE" },
  status: "ACTIVE",
  security_version: 1,
  authorization_version: 1,
  effective_roles: [],
  active_credential_count: 1,
  created_at: "2026-08-03T00:00:00Z",
  updated_at: "2026-08-03T00:00:00Z",
};

const permissionDefinition: PermissionDefinition = {
  id: "permission-1",
  code: "workflow.run.create",
  domain: "workflow",
  resource: "run",
  action: "create",
  risk_level: "NORMAL",
  status: "ACTIVE",
};

function renderView(path: string) {
  return render(
    <ToastProvider>
      <TooltipProvider>
        <MemoryRouter initialEntries={[path]}>
          <IdentityManagement me={null} permissions={permissions} />
        </MemoryRouter>
      </TooltipProvider>
    </ToastProvider>,
  );
}

afterEach(cleanup);

describe("IdentityManagement OPAQUE contract behavior", () => {
  beforeEach(async () => {
    await i18nReady;
    await setLanguagePreference("en-US");
    for (const mock of Object.values(api)) mock.mockReset();
    api.list_users.mockResolvedValue({ total: 0, items: [] });
    api.list_registration_applications.mockResolvedValue({ total: 1, items: [application] });
    api.list_roles.mockResolvedValue({ total: 0, items: [] });
    api.list_service_accounts.mockResolvedValue({ total: 1, items: [serviceAccount] });
    api.list_current_sessions.mockResolvedValue({ total: 0, items: [] });
    api.list_permission_definitions.mockResolvedValue({ total: 1, items: [permissionDefinition] });
    opaque.startRegistration.mockResolvedValue({ state: { value: "registration-state" }, registrationRequest: "registration-request" });
    opaque.finishRegistration.mockResolvedValue({ registrationRecord: "registration-record" });
  });

  it("shows registration approval only after the API resolves", async () => {
    let resolveApproval!: (value: unknown) => void;
    api.approve_registration_application.mockReturnValue(new Promise((resolve) => { resolveApproval = resolve; }));
    renderView("/identity/registration-applications");

    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    expect(screen.queryByText("Registration approved")).not.toBeInTheDocument();

    resolveApproval({ application: { ...application, status: "APPROVED" }, user: { ...user, status: "ACTIVE" } });
    expect(await screen.findByText("Registration approved")).toBeInTheDocument();
    expect(api.approve_registration_application).toHaveBeenCalledWith({ registration_application_id: "registration-1" });
  });

  it("requires a rejection reason and sends the trimmed reason", async () => {
    api.reject_registration_application.mockResolvedValue({ application, user });
    renderView("/identity/registration-applications");

    fireEvent.click(await screen.findByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Reject" }));
    expect(await within(dialog).findByText("Enter a rejection reason")).toBeInTheDocument();
    expect(api.reject_registration_application).not.toHaveBeenCalled();

    fireEvent.change(dialog.querySelector('[name="reason"]')!, { target: { value: "  duplicate account  " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(api.reject_registration_application).toHaveBeenCalledWith(
      { registration_application_id: "registration-1" },
      { reason: "duplicate account" },
    ));
  });

  it("uses the OPAQUE registration flow and does not return an initial password", async () => {
    api.admin_register_start.mockResolvedValue({ exchange_id: "exchange-1", registration_response: "registration-response" });
    api.admin_register_finish.mockResolvedValue({ user: { ...user, status: "ACTIVE" }, first_login_required: true });
    renderView("/identity/users");

    fireEvent.click(await screen.findByRole("button", { name: "New user" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(dialog.querySelector('[name="username"]')!, { target: { value: "new-user" } });
    fireEvent.change(dialog.querySelector('[name="display_name"]')!, { target: { value: "New User" } });
    fireEvent.change(dialog.querySelector('[name="email"]')!, { target: { value: "new@example.com" } });
    fireEvent.change(dialog.querySelector('[name="password"]')!, { target: { value: "password1" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(api.admin_register_start).toHaveBeenCalledWith({
      username: "new-user", email: "new@example.com", display_name: "New User", registration_request: "registration-request"
    }));
    expect(screen.queryByText("Initial password")).not.toBeInTheDocument();
    expect(screen.queryByText("initial-secret")).not.toBeInTheDocument();
  });

  it("uses client_secret for service account creation and credential rotation", async () => {
    api.create_service_account.mockResolvedValue({ service_account: serviceAccount, credential: {}, client_secret: "created-secret" });
    api.rotate_service_account_credential.mockResolvedValue({ service_account: serviceAccount, credential: {}, client_secret: "rotated-secret" });
    renderView("/identity/service-accounts");

    fireEvent.click(await screen.findByRole("button", { name: "New service account" }));
    const createDialog = await screen.findByRole("dialog");
    fireEvent.change(createDialog.querySelector('[name="code"]')!, { target: { value: "WORKER_TWO" } });
    fireEvent.change(createDialog.querySelector('[name="name"]')!, { target: { value: "Worker Two" } });
    fireEvent.click(within(createDialog).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("created-secret")).toBeInTheDocument();

    const secretDialog = screen.getByRole("dialog");
    fireEvent.click(within(secretDialog).getAllByRole("button", { name: "Close" })[0]);
    await waitFor(() => expect(screen.queryByText("created-secret")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Rotate credential" }));
    expect(await screen.findByText("rotated-secret")).toBeInTheDocument();
    expect(api.rotate_service_account_credential).toHaveBeenCalledWith({ service_account_id: "service-1" }, {});
  });

  it("replaces role permissions with permission-code items", async () => {
    api.create_role.mockResolvedValue(role);
    api.replace_role_permissions.mockResolvedValue({ ...role, permission_codes: ["identity.user.read", "identity.user.manage"] });
    renderView("/identity/roles");

    fireEvent.click(await screen.findByRole("button", { name: "New role" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(dialog.querySelector('[name="code"]')!, { target: { value: "REVIEWER" } });
    fireEvent.change(dialog.querySelector('[name="name"]')!, { target: { value: "Reviewer" } });
    fireEvent.change(dialog.querySelector('[name="permission_codes"]')!, { target: { value: "identity.user.read\nidentity.user.manage" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => expect(api.replace_role_permissions).toHaveBeenCalledWith(
      { role_id: "role-1" },
      { items: [{ permission_code: "identity.user.read" }, { permission_code: "identity.user.manage" }] },
    ));
  });

  it("labels the current session and prevents revoking it", async () => {
    const currentSession: Session = {
      id: "session-1",
      client_id: "web",
      device_info: "Chrome",
      status: "ACTIVE",
      is_current: true,
      created_at: "2026-08-03T00:00:00Z",
      expires_at: "2026-08-04T00:00:00Z",
    };
    api.list_current_sessions.mockResolvedValue({ total: 1, items: [currentSession] });
    renderView("/identity/sessions");

    expect(await screen.findByText("Current session")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revoke session" })).toBeDisabled();
  });

  it("submits the permission catalog keyword", async () => {
    renderView("/identity/permissions");

    const search = await screen.findByRole("searchbox", { name: "Search list" });
    fireEvent.change(search, { target: { value: "workflow.run" } });
    fireEvent.submit(search.closest("form")!);

    await waitFor(() => expect(api.list_permission_definitions).toHaveBeenLastCalledWith({
      page_num: 0,
      page_size: 20,
      keyword: "workflow.run",
    }));
  });
});
