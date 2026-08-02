import { useEffect, useMemo, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Copy, KeyRound, LockKeyhole, RefreshCw, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  admin_create_user,
  change_password,
  create_group,
  create_role,
  create_service_account,
  disable_service_account,
  disable_user,
  enable_service_account,
  enable_user,
  get_current_user,
  list_current_sessions,
  list_groups,
  list_permission_definitions,
  list_roles,
  list_service_accounts,
  list_users,
  logout_all_sessions,
  replace_role_permissions,
  revoke_session,
  rotate_service_account_credential,
  unlock_user,
  update_current_user,
  update_group,
  update_role,
  update_service_account,
  update_user,
  delete_user,
  type Group,
  type PermissionDefinition,
  type Role,
  type ServiceAccount,
  type Session,
  type User,
} from "../shared/api/generated/identity-client";
import type { MeResponse } from "../shared/api/types";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/ToastViewport";
import { formatDateTime, getLocalizedErrorMessage, translate as i18nText } from "../i18n";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, StatusBadge, Textarea } from "../components/ui";
import {
  DataTable,
  ListEmptyState,
  ListErrorState,
  ListFilterBar,
  ListPage,
  ListPagination,
  ListSearch,
  ListSelectFilter,
  ListToolbar,
  RowAction,
  type DataTableColumn,
  type PaginationState,
} from "../components/ui/list-system";
import styles from "./IdentityManagement.module.css";

type IdentityView = "users" | "groups" | "roles" | "permissions" | "service-accounts" | "sessions" | "profile";

export interface IdentityPermissions {
  canReadUsers: boolean;
  canManageUsers: boolean;
  canManageGroups: boolean;
  canManageRoles: boolean;
  canReadPermissions: boolean;
  canReadServiceAccounts: boolean;
  canManageServiceAccounts: boolean;
  canManageSessions: boolean;
}

export function IdentityManagement({ me, permissions }: { me: MeResponse | null; permissions: IdentityPermissions }) {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const view = identityView(location.pathname);
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissionDefinitions, setPermissionDefinitions] = useState<PermissionDefinition[]>([]);
  const [serviceAccounts, setServiceAccounts] = useState<ServiceAccount[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"user" | "group" | "role" | "service" | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [credential, setCredential] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);

  const title = view === "users" ? "pages.usersTitle" : view === "groups" ? "pages.groupsTitle" : view === "roles" ? "pages.rolesTitle" : view === "permissions" ? "pages.permissionsTitle" : view === "service-accounts" ? "pages.serviceAccountsTitle" : view === "sessions" ? "pages.sessionsTitle" : "pages.profileTitle";
  const description = view === "users" ? "pages.usersDesc" : view === "groups" ? "pages.groupsDesc" : view === "roles" ? "pages.rolesDesc" : view === "permissions" ? "pages.permissionsDesc" : view === "service-accounts" ? "pages.serviceAccountsDesc" : view === "sessions" ? "pages.sessionsDesc" : "pages.profileDesc";

  async function loadView(nextPage = page) {
    setLoading(true);
    setError(null);
    try {
      if (view === "users") {
        const response = unwrap(await list_users({ page_num: nextPage, page_size: pageSize, keyword: keyword.trim() || undefined, statuses: status || undefined }));
        setUsers(response.items);
        setTotal(response.total);
      } else if (view === "groups") {
        const response = unwrap(await list_groups({ page_num: nextPage, page_size: pageSize }));
        setGroups(response.items);
        setTotal(response.total);
      } else if (view === "roles") {
        const response = unwrap(await list_roles({ page_num: nextPage, page_size: pageSize }));
        setRoles(response.items);
        setTotal(response.total);
      } else if (view === "permissions") {
        const response = unwrap(await list_permission_definitions({ page_num: nextPage, page_size: pageSize, keyword: keyword.trim() || undefined }));
        setPermissionDefinitions(response.items);
        setTotal(response.total);
      } else if (view === "service-accounts") {
        const response = unwrap(await list_service_accounts({ page_num: nextPage, page_size: pageSize, keyword: keyword.trim() || undefined }));
        setServiceAccounts(response.items);
        setTotal(response.total);
      } else if (view === "sessions") {
        const response = unwrap(await list_current_sessions({ page_num: nextPage, page_size: pageSize }));
        setSessions(response.items);
        setTotal(response.total);
      }
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setPage(0);
    setKeyword("");
    setStatus("");
  }, [view]);

  useEffect(() => {
    if (view === "profile") return;
    void loadView(page);
  }, [view, page, pageSize, status]);

  function search() {
    if (page === 0) void loadView(0);
    else setPage(0);
  }

  function openCreate() {
    if (view === "users") setDialog("user");
    if (view === "groups") setDialog("group");
    if (view === "roles") setDialog("role");
    if (view === "service-accounts") setDialog("service");
  }

  function showError(nextError: unknown) {
    setError(nextError);
    toast.error(i18nText("states.requestFailed"), nextError);
  }

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "disable-user") await disable_user({ user_id: confirm.row.id });
      if (confirm.kind === "enable-user") await enable_user({ user_id: confirm.row.id });
      if (confirm.kind === "unlock-user") await unlock_user({ user_id: confirm.row.id });
      if (confirm.kind === "delete-user") await delete_user({ user_id: confirm.row.id });
      if (confirm.kind === "revoke-session") await revoke_session({ session_id: confirm.row.id });
      if (confirm.kind === "logout-all") await logout_all_sessions();
      setConfirm(null);
      toast.success(i18nText(confirm.kind === "delete-user" ? "toast.deleted" : confirm.kind === "revoke-session" ? "toast.revoked" : confirm.kind === "logout-all" ? "toast.loggedOutAll" : confirm.kind === "unlock-user" ? "toast.unlocked" : confirm.kind === "enable-user" ? "toast.enabled" : "toast.disabled", {}, "identity"));
      await loadView(page);
    } catch (actionError) {
      showError(actionError);
    }
  }

  async function toggleServiceAccount(account: ServiceAccount) {
    try {
      if (account.status === "ACTIVE") await disable_service_account({ service_account_id: account.id });
      else await enable_service_account({ service_account_id: account.id });
      toast.success(i18nText(account.status === "ACTIVE" ? "toast.disabled" : "toast.enabled", {}, "identity"));
      await loadView(page);
    } catch (actionError) {
      showError(actionError);
    }
  }

  async function rotateCredential(account: ServiceAccount) {
    try {
      const response = unwrap(await rotate_service_account_credential({ service_account_id: account.id }));
      setCredential(response.credential);
      toast.success(i18nText("toast.rotated", {}, "identity"));
    } catch (actionError) {
      showError(actionError);
    }
  }

  const tableRows = view === "users" ? users : view === "groups" ? groups : view === "roles" ? roles : view === "permissions" ? permissionDefinitions : view === "service-accounts" ? serviceAccounts : sessions;
  const columns = view === "users" ? userColumns({ onEdit: (row) => { setEditingUser(row); setDialog("user"); }, onConfirm: setConfirm, currentUserID: me?.user.id }) : view === "groups" ? groupColumns({ onEdit: (row) => { setEditingGroup(row); setDialog("group"); } }) : view === "roles" ? roleColumns({ onEdit: (row) => { setEditingRole(row); setDialog("role"); } }) : view === "permissions" ? permissionColumns() : view === "service-accounts" ? serviceAccountColumns({ onToggle: toggleServiceAccount, onRotate: rotateCredential }) : sessionColumns({ onConfirm: setConfirm });

  if (view === "profile") return <ProfilePage me={me} />;

  return (
    <section className={styles.root}>
      <IdentityHero view={view} />
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <div><h2>{i18nText(title, {}, "identity")}</h2><p>{i18nText(description, {}, "identity")}</p></div>
          <div className="flex flex-wrap gap-2">
            {view === "sessions" ? <Button variant="outline" type="button" onClick={() => setConfirm({ kind: "logout-all", row: { id: "all" } })}><LockKeyhole />{i18nText("actions.logoutAll", {}, "identity")}</Button> : null}
            {canCreate(view, permissions) ? <Button type="button" onClick={openCreate}><UserRound />{i18nText(createLabel(view), {}, "identity")}</Button> : null}
          </div>
        </div>
        <ListPage
          aria-label={i18nText(title, {}, "identity")}
          toolbar={<ListToolbar
            search={view === "users" || view === "permissions" || view === "service-accounts" ? <ListSearch value={keyword} onChange={(event) => setKeyword(event.target.value)} onSearch={search} placeholder={i18nText("actions.search", {}, "common")} aria-label={i18nText("list.search", {}, "common")} /> : undefined}
            filters={view === "users" ? <ListFilterBar><ListSelectFilter label={i18nText("fields.status", {}, "identity")} value={status || "__all"} onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPage(0); }} options={[["__all", i18nText("states.all", {}, "common")], ["ACTIVE", i18nText("status.ACTIVE", {}, "identity")], ["PENDING", i18nText("status.PENDING", {}, "identity")], ["DISABLED", i18nText("status.DISABLED", {}, "identity")], ["LOCKED", i18nText("status.LOCKED", {}, "identity")]]} /></ListFilterBar> : undefined}
            utilityActions={<Button variant="outline" size="icon" type="button" aria-label={i18nText("actions.refresh", {}, "identity")} title={i18nText("actions.refresh", {}, "identity")} disabled={loading} onClick={() => void loadView(page)}><RefreshCw className={loading ? "animate-spin" : ""} /></Button>}
          />}
          pagination={<ListPagination pagination={{ page, pageSize, total }} itemCount={tableRows.length} loading={loading} onPageChange={setPage} onPageSizeChange={(next) => { setPageSize(next); setPage(0); }} />}
        >
          <DataTable aria-label={i18nText(title, {}, "identity")} rows={tableRows} columns={columns as DataTableColumn<typeof tableRows[number]>[]} getRowId={(row) => row.id} loading={loading} busy={loading} errorState={error ? <ListErrorState message={getLocalizedErrorMessage(error)} onRetry={() => void loadView(page)} /> : undefined} emptyState={<ListEmptyState title={i18nText("empty", {}, "identity")} />} rowActions={undefined} minWidth={view === "permissions" ? 980 : 960} />
        </ListPage>
      </div>
      <UserDialog open={dialog === "user"} user={editingUser} onOpenChange={(open) => { if (!open) { setDialog(null); setEditingUser(null); } }} onSaved={() => { setDialog(null); setEditingUser(null); toast.success(i18nText(editingUser ? "toast.updated" : "toast.created", {}, "identity")); void loadView(page); }} />
      <GroupDialog open={dialog === "group"} group={editingGroup} onOpenChange={(open) => { if (!open) { setDialog(null); setEditingGroup(null); } }} onSaved={() => { setDialog(null); setEditingGroup(null); toast.success(i18nText(editingGroup ? "toast.updated" : "toast.created", {}, "identity")); void loadView(page); }} />
      <RoleDialog open={dialog === "role"} role={editingRole} onOpenChange={(open) => { if (!open) { setDialog(null); setEditingRole(null); } }} onSaved={() => { setDialog(null); setEditingRole(null); toast.success(i18nText(editingRole ? "toast.updated" : "toast.created", {}, "identity")); void loadView(page); }} />
      <ServiceAccountDialog open={dialog === "service"} onOpenChange={(open) => { if (!open) setDialog(null); }} onSaved={(value) => { setDialog(null); setCredential(value); toast.success(i18nText("toast.created", {}, "identity")); void loadView(page); }} />
      <CredentialDialog credential={credential} onClose={() => setCredential(null)} />
      {confirm ? <ConfirmDialog title={confirmTitle(confirm.kind)} description={confirmDescription(confirm.kind)} tone={confirm.kind === "delete-user" ? "danger" : "default"} onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
    </section>
  );
}

function IdentityHero({ view }: { view: IdentityView }) {
  return (
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        <p className={styles.heroKicker}>IDENTITY / ACCESS CONTROL</p>
        <h1>{i18nText(view === "users" ? "pages.usersTitle" : view === "sessions" ? "pages.sessionsTitle" : "pages.overviewTitle", {}, "identity")}</h1>
        <p>{i18nText(view === "users" ? "pages.usersDesc" : view === "sessions" ? "pages.sessionsDesc" : "pages.overviewDesc", {}, "identity")}</p>
      </div>
    </section>
  );
}

function ProfilePage({ me }: { me: MeResponse | null }) {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<unknown>(null);
  const profileSchema = z.object({ display_name: z.string().trim().min(1), alias: z.string(), email: z.string().email(), phone: z.string() });
  const passwordSchema = z.object({ old_password: z.string().min(1), new_password: z.string().min(1), confirm_password: z.string().min(1) }).refine((values) => values.new_password === values.confirm_password, { path: ["confirm_password"], message: i18nText("auth.passwordMismatch", {}, "identity") });
  const profileForm = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { display_name: me?.user.name || "", alias: "", email: "", phone: "" } });
  const passwordForm = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { old_password: "", new_password: "", confirm_password: "" } });

  useEffect(() => {
    get_current_user().then((response) => {
      const value = unwrap(response);
      setUser(value);
      profileForm.reset({ display_name: value.display_name, alias: value.alias || "", email: value.email || "", phone: value.phone || "" });
    }).catch(setError);
  }, []);

  async function saveProfile(values: z.infer<typeof profileSchema>) {
    try {
      const next = unwrap(await update_current_user(values));
      setUser(next);
      toast.success(i18nText("profile.saved", {}, "identity"));
    } catch (saveError) {
      setError(saveError);
    }
  }

  async function savePassword(values: z.infer<typeof passwordSchema>) {
    try {
      await change_password(values);
      passwordForm.reset();
      toast.success(i18nText("profile.passwordChanged", {}, "identity"));
    } catch (saveError) {
      setError(saveError);
    }
  }

  return (
    <section className={styles.root}>
      <IdentityHero view="profile" />
      {searchParams.has("firstLogin") ? <div className={styles.detailStrip}><ShieldCheck size={16} /><strong>{i18nText("profile.firstLogin", {}, "identity")}</strong></div> : null}
      {error ? <ListErrorState message={getLocalizedErrorMessage(error)} /> : null}
      <div className={styles.profileGrid}>
        <Card><CardHeader><CardTitle>{i18nText("pages.profileTitle", {}, "identity")}</CardTitle><CardDescription>{i18nText("pages.profileDesc", {}, "identity")}</CardDescription></CardHeader><CardContent><form className={styles.formStack} onSubmit={profileForm.handleSubmit(saveProfile)}><Field label={i18nText("profile.displayName", {}, "identity")} error={profileForm.formState.errors.display_name?.message}><Input {...profileForm.register("display_name")} /></Field><Field label={i18nText("profile.alias", {}, "identity")} error={profileForm.formState.errors.alias?.message}><Input {...profileForm.register("alias")} /></Field><Field label={i18nText("profile.email", {}, "identity")} error={profileForm.formState.errors.email?.message}><Input type="email" {...profileForm.register("email")} /></Field><Field label={i18nText("profile.phone", {}, "identity")} error={profileForm.formState.errors.phone?.message}><Input {...profileForm.register("phone")} /></Field><div><Button type="submit" disabled={profileForm.formState.isSubmitting}>{i18nText("actions.save", {}, "identity")}</Button></div></form></CardContent></Card>
        <Card><CardHeader><CardTitle>{i18nText("actions.changePassword", {}, "identity")}</CardTitle><CardDescription>{user?.username || ""}</CardDescription></CardHeader><CardContent><form className={styles.formStack} onSubmit={passwordForm.handleSubmit(savePassword)}><Field label={i18nText("profile.oldPassword", {}, "identity")} error={passwordForm.formState.errors.old_password?.message}><Input type="password" autoComplete="current-password" {...passwordForm.register("old_password")} /></Field><Field label={i18nText("profile.newPassword", {}, "identity")} error={passwordForm.formState.errors.new_password?.message}><Input type="password" autoComplete="new-password" {...passwordForm.register("new_password")} /></Field><Field label={i18nText("profile.confirmPassword", {}, "identity")} error={passwordForm.formState.errors.confirm_password?.message}><Input type="password" autoComplete="new-password" {...passwordForm.register("confirm_password")} /></Field><div><Button type="submit" disabled={passwordForm.formState.isSubmitting}>{i18nText("actions.changePassword", {}, "identity")}</Button></div></form></CardContent></Card>
      </div>
    </section>
  );
}

function UserDialog({ open, user, onOpenChange, onSaved }: { open: boolean; user: User | null; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const schema = z.object({ username: z.string().trim().min(1), email: z.string().email(), display_name: z.string().trim().min(1), initial_password: z.string(), status: z.enum(["ACTIVE", "PENDING", "DISABLED", "LOCKED"]) });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { username: "", email: "", display_name: "", initial_password: "", status: "ACTIVE" } });
  useEffect(() => { form.reset({ username: user?.username || "", email: user?.email || "", display_name: user?.display_name || "", initial_password: "", status: (user?.status as z.infer<typeof schema>["status"]) || "ACTIVE" }); }, [user, open]);
  async function submit(values: z.infer<typeof schema>) {
    if (user) await update_user({ user_id: user.id }, { email: values.email, display_name: values.display_name, status: values.status });
    else await admin_create_user({ username: values.username, email: values.email, display_name: values.display_name, status: values.status === "PENDING" ? "PENDING" : "ACTIVE", initial_password: values.initial_password || null });
    onSaved();
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent variant="panel"><DialogHeader><DialogTitle>{i18nText(user ? "dialogs.editUser" : "dialogs.createUser", {}, "identity")}</DialogTitle></DialogHeader><form className={styles.formStack} onSubmit={form.handleSubmit(submit)}><Field label={i18nText("auth.username", {}, "identity")} error={form.formState.errors.username?.message}><Input disabled={Boolean(user)} {...form.register("username")} /></Field><Field label={i18nText("auth.displayName", {}, "identity")} error={form.formState.errors.display_name?.message}><Input {...form.register("display_name")} /></Field><Field label={i18nText("auth.email", {}, "identity")} error={form.formState.errors.email?.message}><Input type="email" {...form.register("email")} /></Field>{user ? null : <Field label={i18nText("auth.password", {}, "identity")} error={form.formState.errors.initial_password?.message}><Input type="password" autoComplete="new-password" {...form.register("initial_password")} /></Field>}<SelectField label={i18nText("fields.status", {}, "identity")} value={form.watch("status")} onValueChange={(value) => form.setValue("status", value as z.infer<typeof schema>["status"])} options={[["ACTIVE", i18nText("status.ACTIVE", {}, "identity")], ["PENDING", i18nText("status.PENDING", {}, "identity")], ["DISABLED", i18nText("status.DISABLED", {}, "identity")], ["LOCKED", i18nText("status.LOCKED", {}, "identity")]]} /><DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{i18nText("actions.cancel", {}, "identity")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{i18nText("actions.save", {}, "identity")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function GroupDialog({ open, group, onOpenChange, onSaved }: { open: boolean; group: Group | null; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const schema = z.object({ code: z.string().trim().min(1), name: z.string().trim().min(1), description: z.string(), status: z.enum(["ACTIVE", "DISABLED"]) });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { code: "", name: "", description: "", status: "ACTIVE" } });
  useEffect(() => { form.reset({ code: group?.code || "", name: group?.name || "", description: group?.description || "", status: group?.status || "ACTIVE" }); }, [group, open]);
  async function submit(values: z.infer<typeof schema>) { if (group) await update_group({ group_id: group.id }, values); else await create_group(values); onSaved(); }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent variant="panel"><DialogHeader><DialogTitle>{i18nText(group ? "dialogs.editGroup" : "dialogs.createGroup", {}, "identity")}</DialogTitle></DialogHeader><form className={styles.formStack} onSubmit={form.handleSubmit(submit)}><Field label={i18nText("fields.code", {}, "identity")} error={form.formState.errors.code?.message}><Input disabled={Boolean(group)} {...form.register("code")} /></Field><Field label={i18nText("fields.name", {}, "identity")} error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><Field label={i18nText("fields.description", {}, "identity")} error={form.formState.errors.description?.message}><Textarea {...form.register("description")} /></Field><SelectField label={i18nText("fields.status", {}, "identity")} value={form.watch("status")} onValueChange={(value) => form.setValue("status", value as "ACTIVE" | "DISABLED")} options={[["ACTIVE", i18nText("status.ACTIVE", {}, "identity")], ["DISABLED", i18nText("status.DISABLED", {}, "identity")]]} /><DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{i18nText("actions.cancel", {}, "identity")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{i18nText("actions.save", {}, "identity")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function RoleDialog({ open, role, onOpenChange, onSaved }: { open: boolean; role: Role | null; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const schema = z.object({ code: z.string().trim().min(1), name: z.string().trim().min(1), description: z.string(), status: z.enum(["ACTIVE", "DISABLED"]), permission_codes: z.string() });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { code: "", name: "", description: "", status: "ACTIVE", permission_codes: "" } });
  useEffect(() => { form.reset({ code: role?.code || "", name: role?.name || "", description: role?.description || "", status: role?.status || "ACTIVE", permission_codes: role?.permission_codes.join("\n") || "" }); }, [role, open]);
  async function submit(values: z.infer<typeof schema>) { const body = { code: values.code, name: values.name, description: values.description, status: values.status }; const saved = role ? await update_role({ role_id: role.id }, body) : await create_role(body); const next = unwrap(saved); await replace_role_permissions({ role_id: next.id }, { permission_codes: values.permission_codes.split(/\s*[,\n]\s*/).filter(Boolean) }); onSaved(); }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent variant="panel"><DialogHeader><DialogTitle>{i18nText(role ? "dialogs.editRole" : "dialogs.createRole", {}, "identity")}</DialogTitle><DialogDescription>{i18nText("pages.rolesDesc", {}, "identity")}</DialogDescription></DialogHeader><form className={styles.formStack} onSubmit={form.handleSubmit(submit)}><Field label={i18nText("fields.code", {}, "identity")} error={form.formState.errors.code?.message}><Input disabled={Boolean(role)} {...form.register("code")} /></Field><Field label={i18nText("fields.name", {}, "identity")} error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><Field label={i18nText("fields.description", {}, "identity")} error={form.formState.errors.description?.message}><Textarea {...form.register("description")} /></Field><Field label={i18nText("fields.permissions", {}, "identity")} error={form.formState.errors.permission_codes?.message}><Textarea variant="code" {...form.register("permission_codes")} /></Field><DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{i18nText("actions.cancel", {}, "identity")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{i18nText("actions.save", {}, "identity")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function ServiceAccountDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; onSaved: (credential: string) => void }) {
  const schema = z.object({ code: z.string().trim().min(1), name: z.string().trim().min(1), description: z.string(), owner_type: z.enum(["SYSTEM", "WORKER", "AGENT", "APPLICATION", "EXTERNAL"]), permission_codes: z.string() });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { code: "", name: "", description: "", owner_type: "WORKER", permission_codes: "" } });
  useEffect(() => { if (open) form.reset({ code: "", name: "", description: "", owner_type: "WORKER", permission_codes: "" }); }, [open]);
  async function submit(values: z.infer<typeof schema>) { const response = unwrap(await create_service_account({ code: values.code, name: values.name, description: values.description, owner_type: values.owner_type, permission_codes: values.permission_codes.split(/\s*[,\n]\s*/).filter(Boolean) })); onSaved(response.credential); }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent variant="panel"><DialogHeader><DialogTitle>{i18nText("dialogs.createServiceAccount", {}, "identity")}</DialogTitle></DialogHeader><form className={styles.formStack} onSubmit={form.handleSubmit(submit)}><Field label={i18nText("fields.code", {}, "identity")} error={form.formState.errors.code?.message}><Input {...form.register("code")} /></Field><Field label={i18nText("fields.name", {}, "identity")} error={form.formState.errors.name?.message}><Input {...form.register("name")} /></Field><SelectField label={i18nText("fields.ownerType", {}, "identity")} value={form.watch("owner_type")} onValueChange={(value) => form.setValue("owner_type", value as z.infer<typeof schema>["owner_type"])} options={[["WORKER", "WORKER"], ["AGENT", "AGENT"], ["APPLICATION", "APPLICATION"], ["EXTERNAL", "EXTERNAL"], ["SYSTEM", "SYSTEM"]]} /><Field label={i18nText("fields.description", {}, "identity")} error={form.formState.errors.description?.message}><Textarea {...form.register("description")} /></Field><Field label={i18nText("fields.permissions", {}, "identity")} error={form.formState.errors.permission_codes?.message}><Textarea variant="code" {...form.register("permission_codes")} /></Field><DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{i18nText("actions.cancel", {}, "identity")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{i18nText("actions.save", {}, "identity")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function CredentialDialog({ credential, onClose }: { credential: string | null; onClose: () => void }) {
  const toast = useToast();
  return <Dialog open={Boolean(credential)} onOpenChange={(open) => !open && onClose()}><DialogContent variant="panel"><DialogHeader><DialogTitle>{i18nText("dialogs.credential", {}, "identity")}</DialogTitle><DialogDescription>{i18nText("dialogs.credentialOnce", {}, "identity")}</DialogDescription></DialogHeader><div className={styles.credentialBox}><code className={styles.credentialValue}>{credential}</code><div><Button type="button" variant="outline" onClick={() => { if (credential) void navigator.clipboard?.writeText(credential); toast.success(i18nText("dialogs.credentialCopied", {}, "identity")); }}><Copy />{i18nText("actions.copy", {}, "common")}</Button></div></div><DialogFooter><Button type="button" onClick={onClose}>{i18nText("actions.close", {}, "common")}</Button></DialogFooter></DialogContent></Dialog>;
}

function Field({ label, error, children }: { label: ReactNode; error?: string; children: ReactNode }) { return <div className={styles.field}><Label>{label}</Label>{children}{error ? <p className={styles.fieldError}>{error}</p> : null}</div>; }
function SelectField({ label, value, onValueChange, options }: { label: ReactNode; value: string; onValueChange: (value: string) => void; options: readonly [string, string][] }) { return <div className={styles.field}><Label>{label}</Label><Select value={value} onValueChange={onValueChange}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{options.map(([option, text]) => <SelectItem key={option} value={option}>{text}</SelectItem>)}</SelectContent></Select></div>; }

function userColumns({ onEdit, onConfirm, currentUserID }: { onEdit: (row: User) => void; onConfirm: (target: ConfirmTarget) => void; currentUserID?: string }): DataTableColumn<User>[] {
  return [{ id: "user", header: i18nText("nav.users", {}, "identity"), width: "minmax(220px, 1.6fr)", render: (row) => <span className={styles.identityCell}><strong>{row.display_name}</strong><small>@{row.username} · {row.email || "-"}</small></span> }, { id: "roles", header: i18nText("fields.roles", {}, "identity"), render: () => <span className={styles.tag}>USER</span> }, { id: "status", header: i18nText("fields.status", {}, "identity"), width: "minmax(120px, .8fr)", render: (row) => <StatusBadge value={row.status} label={i18nText(`status.${row.status}`, {}, "identity")} /> }, { id: "online", header: "", width: "88px", render: (row) => row.online === null || row.online === undefined ? null : <StatusBadge value={row.online ? "online" : "offline"} label={i18nText(`status.${row.online ? "online" : "offline"}`, {}, "identity")} /> }, { id: "last-login", header: i18nText("fields.lastLogin", {}, "identity"), render: (row) => formatDateTime(row.last_login_at) }, { id: "created", header: i18nText("fields.createdAt", {}, "identity"), render: (row) => formatDateTime(row.created_at) }, { id: "actions", header: i18nText("list.actions", {}, "common"), align: "end", width: "160px", render: (row) => <div className="flex justify-end gap-2"><Button size="table" variant="ghost" type="button" onClick={() => onEdit(row)}>{i18nText("actions.edit", {}, "identity")}</Button>{row.status === "ACTIVE" ? <Button size="table" variant="ghost" type="button" onClick={() => onConfirm({ kind: "disable-user", row })}>{i18nText("actions.disable", {}, "identity")}</Button> : row.status === "LOCKED" ? <Button size="table" variant="ghost" type="button" onClick={() => onConfirm({ kind: "unlock-user", row })}>{i18nText("actions.unlock", {}, "identity")}</Button> : <Button size="table" variant="ghost" type="button" onClick={() => onConfirm({ kind: "enable-user", row })}>{i18nText("actions.enable", {}, "identity")}</Button>}{row.id !== currentUserID ? <Button size="table" variant="danger" type="button" onClick={() => onConfirm({ kind: "delete-user", row })}>{i18nText("actions.delete", {}, "identity")}</Button> : null}</div> }];
}

function groupColumns({ onEdit }: { onEdit: (row: Group) => void }): DataTableColumn<Group>[] { return [{ id: "group", header: i18nText("nav.groups", {}, "identity"), width: "minmax(240px, 1.6fr)", render: (row) => <span className={styles.identityCell}><strong>{row.name}</strong><small className={styles.code}>{row.code}</small></span> }, { id: "members", header: i18nText("fields.members", {}, "identity"), align: "center", render: (row) => row.member_user_ids.length }, { id: "roles", header: i18nText("fields.roles", {}, "identity"), align: "center", render: (row) => row.role_ids.length }, { id: "status", header: i18nText("fields.status", {}, "identity"), render: (row) => <StatusBadge value={row.status} label={i18nText(`status.${row.status}`, {}, "identity")} /> }, { id: "created", header: i18nText("fields.createdAt", {}, "identity"), render: (row) => formatDateTime(row.created_at) }, { id: "actions", header: i18nText("list.actions", {}, "common"), align: "end", width: "100px", render: (row) => <Button size="table" variant="ghost" type="button" onClick={() => onEdit(row)}>{i18nText("actions.edit", {}, "identity")}</Button> }]; }
function roleColumns({ onEdit }: { onEdit: (row: Role) => void }): DataTableColumn<Role>[] { return [{ id: "role", header: i18nText("nav.roles", {}, "identity"), width: "minmax(230px, 1.3fr)", render: (row) => <span className={styles.identityCell}><strong>{row.name}</strong><small className={styles.code}>{row.code}</small></span> }, { id: "permissions", header: i18nText("fields.permissions", {}, "identity"), width: "minmax(300px, 2fr)", render: (row) => <span className={styles.tagList}>{row.permission_codes.slice(0, 3).map((permission) => <span className={styles.tag} key={permission}>{permission}</span>)}{row.permission_codes.length > 3 ? <span className={styles.tag}>+{row.permission_codes.length - 3}</span> : null}</span> }, { id: "builtin", header: i18nText("fields.source", {}, "identity"), render: (row) => row.builtin ? "BUILT-IN" : "CUSTOM" }, { id: "status", header: i18nText("fields.status", {}, "identity"), render: (row) => <StatusBadge value={row.status} label={i18nText(`status.${row.status}`, {}, "identity")} /> }, { id: "actions", header: i18nText("list.actions", {}, "common"), align: "end", width: "100px", render: (row) => <Button size="table" variant="ghost" type="button" disabled={row.builtin} onClick={() => onEdit(row)}>{i18nText("actions.edit", {}, "identity")}</Button> }]; }
function permissionColumns(): DataTableColumn<PermissionDefinition>[] { return [{ id: "permission", header: i18nText("fields.code", {}, "identity"), width: "minmax(260px, 1.6fr)", render: (row) => <span className={styles.code}>{row.code}</span> }, { id: "domain", header: i18nText("fields.source", {}, "identity"), render: (row) => row.domain }, { id: "resource", header: i18nText("fields.name", {}, "identity"), render: (row) => `${row.resource} / ${row.action}` }, { id: "risk", header: i18nText("fields.risk", {}, "identity"), render: (row) => <StatusBadge value={row.risk_level} label={i18nText(`status.${row.risk_level}`, {}, "identity")} /> }, { id: "status", header: i18nText("fields.status", {}, "identity"), render: (row) => row.status }]; }
function serviceAccountColumns({ onToggle, onRotate }: { onToggle: (row: ServiceAccount) => void; onRotate: (row: ServiceAccount) => void }): DataTableColumn<ServiceAccount>[] { return [{ id: "account", header: i18nText("nav.serviceAccounts", {}, "identity"), width: "minmax(240px, 1.5fr)", render: (row) => <span className={styles.identityCell}><strong>{row.name}</strong><small className={styles.code}>{row.code}</small></span> }, { id: "owner", header: i18nText("fields.ownerType", {}, "identity"), render: (row) => row.owner_type }, { id: "status", header: i18nText("fields.status", {}, "identity"), render: (row) => <StatusBadge value={row.status} label={i18nText(`status.${row.status}`, {}, "identity")} /> }, { id: "created", header: i18nText("fields.createdAt", {}, "identity"), render: (row) => formatDateTime(row.created_at) }, { id: "actions", header: i18nText("list.actions", {}, "common"), align: "end", width: "200px", render: (row) => <div className="flex justify-end gap-2"><Button size="table" variant="ghost" type="button" onClick={() => onToggle(row)}>{row.status === "ACTIVE" ? i18nText("actions.disable", {}, "identity") : i18nText("actions.enable", {}, "identity")}</Button><Button size="table" variant="ghost" type="button" onClick={() => onRotate(row)}>{i18nText("actions.rotate", {}, "identity")}</Button></div> }]; }
function sessionColumns({ onConfirm }: { onConfirm: (target: ConfirmTarget) => void }): DataTableColumn<Session>[] { return [{ id: "device", header: i18nText("fields.device", {}, "identity"), width: "minmax(240px, 1.6fr)", render: (row) => <span className={styles.identityCell}><strong>{row.device_info || row.client_id}</strong><small>{row.user_agent || "-"}</small></span> }, { id: "status", header: i18nText("fields.status", {}, "identity"), render: (row) => <StatusBadge value={row.status} label={i18nText(`status.${row.status}`, {}, "identity")} /> }, { id: "last-active", header: i18nText("fields.lastActive", {}, "identity"), render: (row) => formatDateTime(row.last_active_at) }, { id: "expires", header: i18nText("fields.expiresAt", {}, "identity"), render: (row) => formatDateTime(row.expires_at) }, { id: "actions", header: i18nText("list.actions", {}, "common"), align: "end", width: "130px", render: (row) => <Button size="table" variant="danger" type="button" disabled={row.status !== "ACTIVE"} onClick={() => onConfirm({ kind: "revoke-session", row })}>{i18nText("actions.revoke", {}, "identity")}</Button> }]; }

function canCreate(view: IdentityView, permissions: IdentityPermissions) { return (view === "users" && permissions.canManageUsers) || (view === "groups" && permissions.canManageGroups) || (view === "roles" && permissions.canManageRoles) || (view === "service-accounts" && permissions.canManageServiceAccounts); }
function createLabel(view: IdentityView) { return view === "users" ? "actions.createUser" : view === "groups" ? "actions.createGroup" : view === "roles" ? "actions.createRole" : "actions.createServiceAccount"; }
function identityView(pathname: string): IdentityView { const value = pathname.split("/")[2]; return value === "groups" || value === "roles" || value === "permissions" || value === "service-accounts" || value === "sessions" || value === "profile" ? value : "users"; }
type ConfirmTarget = { kind: "disable-user" | "enable-user" | "unlock-user" | "delete-user" | "revoke-session" | "logout-all"; row: { id: string } };
function confirmTitle(kind: ConfirmTarget["kind"]) { return i18nText(kind === "disable-user" ? "dialogs.confirmDisable" : kind === "delete-user" ? "dialogs.confirmDelete" : kind === "revoke-session" ? "dialogs.confirmRevoke" : kind === "logout-all" ? "dialogs.confirmLogoutAll" : "actions.confirm", {}, "identity"); }
function confirmDescription(kind: ConfirmTarget["kind"]) { return kind === "delete-user" ? i18nText("dialogs.confirmDelete", {}, "identity") : kind === "logout-all" ? i18nText("dialogs.confirmLogoutAll", {}, "identity") : i18nText("pages.usersDesc", {}, "identity"); }
function unwrap<T extends object>(value: T): Exclude<T, { code: string; value: unknown }> { if ("code" in value && "value" in value) { const error = value as { code: string; message?: string }; throw new Error(error.message || error.code); } return value as Exclude<T, { code: string; value: unknown }>; }
