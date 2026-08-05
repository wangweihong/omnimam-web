import { useEffect, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type UseFormRegisterReturn } from "react-hook-form";
import { z } from "zod";
import { ClipboardCopy, RefreshCw, ShieldCheck } from "lucide-react";
import {
  get_platform_auth_config,
  get_platform_overview,
  get_platform_audit_log,
  list_platform_audit_logs,
  replace_platform_auth_config,
  type AuditLog,
  type PlatformOverview,
  type SystemAuthConfig,
} from "../shared/api/generated/platform-management-client";
import { ApiError } from "../shared/api/client";
import { useToast } from "../components/ToastViewport";
import { formatDateTime, getLocalizedErrorMessage, translate as i18nText } from "../i18n";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, StatusBadge } from "../components/ui";
import { DataTable, ListEmptyState, ListErrorState, ListFilterBar, ListPage, ListPagination, ListSearch, ListSelectFilter, ListToolbar, type DataTableColumn } from "../components/ui/list-system";
import styles from "./PlatformManagement.module.css";

export interface PlatformPermissions {
  canReadOverview: boolean;
  canReadAuthConfig: boolean;
  canManageAuthConfig: boolean;
  canReadAudit: boolean;
}

type NumberLimits = Readonly<{ min: number; max: number }>;

const authConfigNumberLimits = {
  passwordMinLength: { min: 8, max: 64 },
  passwordMaxLength: { min: 64, max: 256 },
  maxFailedAttempts: { min: 3, max: 20 },
  failureWindowSeconds: { min: 60, max: 86400 },
  lockoutDurationSeconds: { min: 60, max: 86400 },
  onlinePresenceWindowSeconds: { min: 30, max: 3600 },
  accessTokenLifetime: { min: 300, max: 86400 },
  refreshTokenLifetime: { min: 3600, max: 31536000 },
} as const satisfies Record<string, NumberLimits>;

function integerInRange(limits: NumberLimits) {
  const rangeError = () => i18nText("validation.integerRange", limits, "platform-management");
  return z.number({ error: rangeError }).int({ error: rangeError }).min(limits.min, { error: rangeError }).max(limits.max, { error: rangeError });
}

const authConfigSchema = z.object({
  registration_mode: z.enum(["OPEN", "ADMIN_APPROVAL"]),
  password_policy: z.object({
    min_length: integerInRange(authConfigNumberLimits.passwordMinLength),
    max_length: integerInRange(authConfigNumberLimits.passwordMaxLength),
    require_uppercase: z.boolean(),
    require_lowercase: z.boolean(),
    require_digit: z.boolean(),
    require_special_character: z.boolean(),
    disallow_username: z.boolean(),
  }),
  login_failure_policy: z.object({
    max_failed_attempts: integerInRange(authConfigNumberLimits.maxFailedAttempts),
    failure_window_seconds: integerInRange(authConfigNumberLimits.failureWindowSeconds),
    lockout_duration_seconds: integerInRange(authConfigNumberLimits.lockoutDurationSeconds),
  }),
  online_presence_window_seconds: integerInRange(authConfigNumberLimits.onlinePresenceWindowSeconds),
  access_token_lifetime: integerInRange(authConfigNumberLimits.accessTokenLifetime),
  refresh_token_lifetime: integerInRange(authConfigNumberLimits.refreshTokenLifetime),
  resource_version: z.number().int().min(0),
}).superRefine((value, context) => {
  if (value.password_policy.max_length < value.password_policy.min_length) {
    context.addIssue({ code: "custom", path: ["password_policy", "max_length"], message: i18nText("validation.passwordMax", {}, "platform-management") });
  }
  if (value.refresh_token_lifetime <= value.access_token_lifetime) {
    context.addIssue({ code: "custom", path: ["refresh_token_lifetime"], message: i18nText("validation.refreshLifetime", {}, "platform-management") });
  }
});

type AuthConfigFormValues = z.infer<typeof authConfigSchema>;

export function PlatformOverviewPage() {
  const toast = useToast();
  const [data, setData] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try { setData(unwrap(await get_platform_overview())); } catch (loadError) { setError(loadError); } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  if (loading) return <PageFrame title="overviewTitle" description="overviewDesc"><Card><CardContent className="p-6 text-muted-foreground">{i18nText("states.loading", {}, "common")}</CardContent></Card></PageFrame>;
  if (error || !data) return <PageFrame title="overviewTitle" description="overviewDesc"><ListErrorState message={getLocalizedErrorMessage(error)} onRetry={() => void load()} /></PageFrame>;

  const platform = data.platform;
  return <PageFrame title="overviewTitle" description="overviewDesc"><div className={styles.overviewGrid}><div className={styles.panel}><div className={styles.panelHeader}><div><h2>{i18nText("fields.platformName", {}, "platform-management")}</h2><p>{i18nText("pages.overviewDesc", {}, "platform-management")}</p></div><Button variant="outline" size="icon" type="button" aria-label={i18nText("actions.refresh", {}, "platform-management")} title={i18nText("actions.refresh", {}, "platform-management")} onClick={() => void load()}><RefreshCw /></Button></div><div className={styles.metaGrid}><Meta label={i18nText("fields.platformName", {}, "platform-management")} value={platform.platform_name} /><Meta label={i18nText("fields.version", {}, "platform-management")} value={platform.version} /><Meta label={i18nText("fields.environment", {}, "platform-management")} value={platform.environment} /><Meta label={i18nText("fields.deploymentMode", {}, "platform-management")} value={i18nText(`status.${platform.deployment_mode}`, {}, "platform-management")} /><Meta label={i18nText("fields.timezone", {}, "platform-management")} value={platform.timezone} /><Meta label={i18nText("fields.startedAt", {}, "platform-management")} value={formatDateTime(platform.started_at)} /><Meta label={i18nText("fields.uptime", {}, "platform-management")} value={formatUptime(platform.uptime_seconds)} /></div></div><Card><CardHeader><CardTitle>{i18nText("pages.auditTitle", {}, "platform-management")}</CardTitle><CardDescription>{i18nText("pages.auditDesc", {}, "platform-management")}</CardDescription></CardHeader><CardContent className="grid gap-3">{data.recent_audit_logs.length ? data.recent_audit_logs.map((item) => <div key={item.id} className={styles.auditIdentity}><strong>{item.action}</strong><small>{item.source_domain} / {item.source_module} · {formatDateTime(item.created_at)}</small><StatusBadge value={item.result} label={i18nText(`status.${item.result}`, {}, "platform-management")} /></div>) : <ListEmptyState title={i18nText("empty", {}, "platform-management")} />}</CardContent></Card></div></PageFrame>;
}

export function PlatformAuthConfigPage({ canManage }: { canManage: boolean }) {
  const toast = useToast();
  const [config, setConfig] = useState<SystemAuthConfig | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [versionConflict, setVersionConflict] = useState(false);
  const form = useForm<AuthConfigFormValues>({
    resolver: zodResolver(authConfigSchema),
    defaultValues: {
      registration_mode: "ADMIN_APPROVAL",
      password_policy: { min_length: 12, max_length: 128, require_uppercase: true, require_lowercase: true, require_digit: true, require_special_character: true, disallow_username: true },
      login_failure_policy: { max_failed_attempts: 5, failure_window_seconds: 900, lockout_duration_seconds: 900 },
      online_presence_window_seconds: 300,
      access_token_lifetime: 3600,
      refresh_token_lifetime: 2592000,
      resource_version: 0,
    },
  });

  async function load() {
    setLoadError(null);
    setSaveError(null);
    setVersionConflict(false);
    try {
      const next = unwrap(await get_platform_auth_config());
      setConfig(next);
      form.reset(toAuthConfigFormValues(next));
    } catch (nextError) {
      setLoadError(nextError);
    }
  }

  useEffect(() => { void load(); }, []);

  async function refreshLatestVersion() {
    const latest = unwrap(await get_platform_auth_config());
    setConfig(latest);
    form.setValue("resource_version", latest.resource_version, { shouldDirty: true });
  }

  async function submit(values: AuthConfigFormValues) {
    setSaveError(null);
    try {
      const next = unwrap(await replace_platform_auth_config(values));
      setConfig(next);
      form.reset(toAuthConfigFormValues(next));
      setVersionConflict(false);
      toast.success(i18nText("toast.saved", {}, "platform-management"));
    } catch (nextError) {
      setSaveError(nextError);
      if (isAuthConfigVersionConflict(nextError)) {
        setVersionConflict(true);
        try { await refreshLatestVersion(); } catch (refreshError) { setVersionConflict(false); setSaveError(refreshError); }
      }
    }
  }

  if (loadError || !config) return <PageFrame title="authConfigTitle" description="authConfigDesc"><ListErrorState message={getLocalizedErrorMessage(loadError)} onRetry={() => void load()} /></PageFrame>;

  const passwordErrors = form.formState.errors.password_policy;
  const failureErrors = form.formState.errors.login_failure_policy;
  return (
    <PageFrame title="authConfigTitle" description="authConfigDesc">
      <Card>
        <CardHeader><CardTitle>{i18nText("pages.authConfigTitle", {}, "platform-management")}</CardTitle><CardDescription>{i18nText("pages.authConfigDesc", {}, "platform-management")}</CardDescription></CardHeader>
        <CardContent>
          <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(submit)}>
            {saveError ? <div className={versionConflict ? styles.conflictNotice : styles.inlineError} role="alert"><strong>{i18nText(versionConflict ? "states.versionConflict" : "states.saveFailed", {}, "platform-management")}</strong><span>{versionConflict ? i18nText("states.versionConflictDesc", { version: form.watch("resource_version") }, "platform-management") : getLocalizedErrorMessage(saveError)}</span></div> : null}
            <div className={styles.fieldGrid}>
              <div className={styles.field}><Label>{i18nText("fields.registrationMode", {}, "platform-management")}</Label><Select value={form.watch("registration_mode")} disabled={!canManage} onValueChange={(value) => form.setValue("registration_mode", value as AuthConfigFormValues["registration_mode"], { shouldDirty: true })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="OPEN">{i18nText("status.OPEN", {}, "platform-management")}</SelectItem><SelectItem value="ADMIN_APPROVAL">{i18nText("status.ADMIN_APPROVAL", {}, "platform-management")}</SelectItem></SelectContent></Select></div>
              <ReadOnlyField label={i18nText("fields.allowRegistration", {}, "platform-management")} value={i18nText(config.allow_registration ? "status.YES" : "status.NO", {}, "platform-management")} />
              <NumberField label="fields.presenceWindow" limits={authConfigNumberLimits.onlinePresenceWindowSeconds} error={form.formState.errors.online_presence_window_seconds?.message} disabled={!canManage} inputProps={form.register("online_presence_window_seconds", { valueAsNumber: true })} />
              <NumberField label="fields.accessLifetime" limits={authConfigNumberLimits.accessTokenLifetime} error={form.formState.errors.access_token_lifetime?.message} disabled={!canManage} inputProps={form.register("access_token_lifetime", { valueAsNumber: true })} />
              <NumberField label="fields.refreshLifetime" limits={authConfigNumberLimits.refreshTokenLifetime} error={form.formState.errors.refresh_token_lifetime?.message} disabled={!canManage} inputProps={form.register("refresh_token_lifetime", { valueAsNumber: true })} />
              <ReadOnlyField label={i18nText("fields.resourceVersion", {}, "platform-management")} value={String(form.watch("resource_version"))} />
            </div>
            <section className={styles.policySection}>
              <h2>{i18nText("fields.passwordPolicy", {}, "platform-management")}</h2>
              <div className={styles.fieldGrid}>
                <NumberField label="fields.passwordMinLength" limits={authConfigNumberLimits.passwordMinLength} error={passwordErrors?.min_length?.message} disabled={!canManage} inputProps={form.register("password_policy.min_length", { valueAsNumber: true })} />
                <NumberField label="fields.passwordMaxLength" limits={authConfigNumberLimits.passwordMaxLength} error={passwordErrors?.max_length?.message} disabled={!canManage} inputProps={form.register("password_policy.max_length", { valueAsNumber: true })} />
              </div>
              <div className={styles.booleanGrid}>{(["require_uppercase", "require_lowercase", "require_digit", "require_special_character", "disallow_username"] as const).map((field) => <Controller key={field} control={form.control} name={`password_policy.${field}`} render={({ field: controlled }) => <label className={styles.booleanField}><Checkbox disabled={!canManage} checked={controlled.value} onCheckedChange={(checked) => controlled.onChange(checked === true)} /><span>{i18nText(`fields.${field}`, {}, "platform-management")}</span></label>} />)}</div>
            </section>
            <section className={styles.policySection}>
              <h2>{i18nText("fields.failurePolicy", {}, "platform-management")}</h2>
              <div className={styles.fieldGrid}>
                <NumberField label="fields.maxFailedAttempts" limits={authConfigNumberLimits.maxFailedAttempts} error={failureErrors?.max_failed_attempts?.message} disabled={!canManage} inputProps={form.register("login_failure_policy.max_failed_attempts", { valueAsNumber: true })} />
                <NumberField label="fields.failureWindow" limits={authConfigNumberLimits.failureWindowSeconds} error={failureErrors?.failure_window_seconds?.message} disabled={!canManage} inputProps={form.register("login_failure_policy.failure_window_seconds", { valueAsNumber: true })} />
                <NumberField label="fields.lockoutDuration" limits={authConfigNumberLimits.lockoutDurationSeconds} error={failureErrors?.lockout_duration_seconds?.message} disabled={!canManage} inputProps={form.register("login_failure_policy.lockout_duration_seconds", { valueAsNumber: true })} />
              </div>
            </section>
            <div className={styles.panel}><div className={styles.panelHeader}><div><h2>{i18nText("fields.hashPolicy", {}, "platform-management")}</h2><p>ARGON2ID_V1</p></div><ShieldCheck size={20} aria-hidden="true" /></div><div className={styles.metaGrid}><Meta label={i18nText("fields.algorithm", {}, "platform-management")} value={config.password_hash_policy.algorithm} /><Meta label={i18nText("fields.memory", {}, "platform-management")} value={`${config.password_hash_policy.memory_kib} KiB`} /><Meta label={i18nText("fields.iterations", {}, "platform-management")} value={String(config.password_hash_policy.iterations)} /><Meta label={i18nText("fields.parallelism", {}, "platform-management")} value={String(config.password_hash_policy.parallelism)} /></div></div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => void load()}>{i18nText("actions.refresh", {}, "platform-management")}</Button>{canManage ? <Button type="submit" disabled={form.formState.isSubmitting}>{i18nText(versionConflict ? "actions.retrySave" : "actions.save", {}, "platform-management")}</Button> : null}</div>
          </form>
        </CardContent>
      </Card>
    </PageFrame>
  );
}

export function PlatformAuditLogsPage() {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [keyword, setKeyword] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [detail, setDetail] = useState<AuditLog | null>(null);
  const toast = useToast();

  async function load(nextPage = page) { setLoading(true); setError(null); try { const response = unwrap(await list_platform_audit_logs({ page_num: nextPage, page_size: pageSize, keyword: keyword.trim() || undefined, result: result ? result as "SUCCESS" | "FAILED" | "DENIED" : undefined })); setItems(response.items); setTotal(response.total); } catch (loadError) { setError(loadError); } finally { setLoading(false); } }
  useEffect(() => { void load(page); }, [page, pageSize, result]);
  function search() { if (page === 0) void load(0); else setPage(0); }
  async function exportLogs() { const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "omnimam-audit-logs.json"; link.click(); URL.revokeObjectURL(url); toast.success(i18nText("toast.exported", {}, "platform-management")); }

  const columns: DataTableColumn<AuditLog>[] = [{ id: "time", header: i18nText("fields.time", {}, "platform-management"), width: "minmax(160px, 1fr)", render: (row) => formatDateTime(row.created_at) }, { id: "operator", header: i18nText("fields.operator", {}, "platform-management"), width: "minmax(150px, 1fr)", render: (row) => <span className={styles.auditIdentity}><strong>{row.principal_id || row.principal_type}</strong><small>{row.actor_user_id || "-"}</small></span> }, { id: "module", header: i18nText("fields.module", {}, "platform-management"), render: (row) => `${row.source_domain} / ${row.source_module}` }, { id: "action", header: i18nText("fields.action", {}, "platform-management"), width: "minmax(220px, 1.4fr)", render: (row) => <span className={styles.code}>{row.action}</span> }, { id: "resource", header: i18nText("fields.resource", {}, "platform-management"), render: (row) => row.target_type ? `${row.target_type}${row.target_id ? ` / ${row.target_id}` : ""}` : "-" }, { id: "result", header: i18nText("fields.result", {}, "platform-management"), render: (row) => <StatusBadge value={row.result} label={i18nText(`status.${row.result}`, {}, "platform-management")} /> }, { id: "request", header: i18nText("fields.requestId", {}, "platform-management"), render: (row) => <span className={styles.code}>{row.request_id || "-"}</span> }];

  return <PageFrame title="auditTitle" description="auditDesc"><ListPage aria-label={i18nText("pages.auditTitle", {}, "platform-management")} toolbar={<ListToolbar search={<ListSearch value={keyword} onChange={(event) => setKeyword(event.target.value)} onSearch={search} placeholder={i18nText("fields.keyword", {}, "platform-management")} aria-label={i18nText("fields.keyword", {}, "platform-management")} />} filters={<ListFilterBar><ListSelectFilter label={i18nText("fields.result", {}, "platform-management")} value={result || "__all"} onValueChange={(value) => { setResult(value === "__all" ? "" : value); setPage(0); }} options={[["__all", i18nText("states.all", {}, "common")], ["SUCCESS", i18nText("status.SUCCESS", {}, "platform-management")], ["FAILED", i18nText("status.FAILED", {}, "platform-management")], ["DENIED", i18nText("status.DENIED", {}, "platform-management")]]} /></ListFilterBar>} utilityActions={<Button variant="outline" size="icon" type="button" aria-label={i18nText("actions.refresh", {}, "platform-management")} title={i18nText("actions.refresh", {}, "platform-management")} disabled={loading} onClick={() => void load(page)}><RefreshCw className={loading ? "animate-spin" : ""} /></Button>} primaryActions={<Button variant="outline" type="button" onClick={() => void exportLogs()}><ClipboardCopy />{i18nText("actions.export", {}, "platform-management")}</Button>} />} pagination={<ListPagination pagination={{ page, pageSize, total }} itemCount={items.length} loading={loading} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}><DataTable aria-label={i18nText("pages.auditTitle", {}, "platform-management")} rows={items} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.action} onRowClick={(row) => { void get_platform_audit_log({ audit_log_id: row.id }).then((value) => setDetail(unwrap(value))).catch(setError); }} loading={loading} errorState={error ? <ListErrorState message={getLocalizedErrorMessage(error)} onRetry={() => void load(page)} /> : undefined} emptyState={<ListEmptyState title={i18nText("empty", {}, "platform-management")} />} minWidth={1180} /></ListPage><AuditDetailDialog audit={detail} onClose={() => setDetail(null)} /></PageFrame>;
}

function PageFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) { return <section className={styles.root}><section className={styles.hero}><div className={styles.heroCopy}><p className={styles.heroKicker}>PLATFORM MANAGEMENT</p><h1>{i18nText(`pages.${title}`, {}, "platform-management")}</h1><p>{i18nText(`pages.${description}`, {}, "platform-management")}</p></div></section>{children}</section>; }
function Meta({ label, value }: { label: string; value: string }) { return <div className={styles.metaItem}><span>{label}</span><strong>{value}</strong></div>; }
function ReadOnlyField({ label, value }: { label: string; value: string }) { return <div className={styles.field}><Label>{label}</Label><Input value={value} readOnly /></div>; }
function Field({ label, labelFor, hint, hintId, error, errorId, children }: { label: string; labelFor?: string; hint?: string; hintId?: string; error?: string; errorId?: string; children: React.ReactNode }) { return <div className={styles.field}><Label htmlFor={labelFor}>{label}</Label>{children}{hint ? <small id={hintId} className={styles.fieldHint}>{hint}</small> : null}{error ? <small id={errorId} className={styles.fieldError} role="alert">{error}</small> : null}</div>; }
function NumberField({ label, limits, error, disabled, inputProps }: { label: string; limits: NumberLimits; error?: string; disabled: boolean; inputProps: UseFormRegisterReturn }) {
  const fieldId = `platform-auth-${inputProps.name.replace(/\./g, "-")}`;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const { onChange, ...registeredInputProps } = inputProps;
  function clampToMaximum(event: React.ChangeEvent<HTMLInputElement>) {
    if (event.currentTarget.value !== "" && event.currentTarget.valueAsNumber > limits.max) {
      event.currentTarget.value = String(limits.max);
    }
    void onChange(event);
  }
  return <Field label={i18nText(label, {}, "platform-management")} labelFor={fieldId} hint={i18nText("validation.rangeHint", limits, "platform-management")} hintId={hintId} error={error} errorId={errorId}><Input {...registeredInputProps} id={fieldId} type="number" min={limits.min} max={limits.max} step={1} disabled={disabled} aria-invalid={Boolean(error)} aria-describedby={`${hintId}${error ? ` ${errorId}` : ""}`} onChange={clampToMaximum} /></Field>;
}
function toAuthConfigFormValues(config: SystemAuthConfig): AuthConfigFormValues { return { registration_mode: config.registration_mode, password_policy: { ...config.password_policy }, login_failure_policy: { ...config.login_failure_policy }, online_presence_window_seconds: config.online_presence_window_seconds, access_token_lifetime: config.access_token_lifetime, refresh_token_lifetime: config.refresh_token_lifetime, resource_version: config.resource_version }; }
function isAuthConfigVersionConflict(error: unknown) { return error instanceof ApiError && error.code === "ERR_PLATFORM_AUTH_CONFIG_VERSION_CONFLICT"; }
function formatUptime(seconds: number) { const days = Math.floor(seconds / 86400); const hours = Math.floor((seconds % 86400) / 3600); const minutes = Math.floor((seconds % 3600) / 60); return days ? `${days}d ${hours}h` : `${hours}h ${minutes}m`; }
function unwrap<T extends object>(value: T): Exclude<T, { code: string; value: unknown }> { if ("code" in value && "value" in value) { const error = value as { code: string; message?: string }; throw new Error(error.message || error.code); } return value as Exclude<T, { code: string; value: unknown }>; }

function AuditDetailDialog({ audit, onClose }: { audit: AuditLog | null; onClose: () => void }) { return <Dialog open={Boolean(audit)} onOpenChange={(open) => !open && onClose()}><DialogContent variant="panel"><DialogHeader><DialogTitle>{i18nText("detail.title", {}, "platform-management")}</DialogTitle><DialogDescription>{audit?.action}</DialogDescription></DialogHeader>{audit ? <div className="grid gap-4"><div className={styles.metaGrid}><Meta label={i18nText("detail.source", {}, "platform-management")} value={`${audit.source_domain} / ${audit.source_module}`} /><Meta label={i18nText("detail.target", {}, "platform-management")} value={`${audit.target_type || "-"}${audit.target_id ? ` / ${audit.target_id}` : ""}`} /><Meta label={i18nText("detail.result", {}, "platform-management")} value={i18nText(`status.${audit.result}`, {}, "platform-management")} /><Meta label={i18nText("detail.request", {}, "platform-management")} value={audit.request_id || "-"} /></div><pre className={styles.jsonValue}>{JSON.stringify(audit.detail || {}, null, 2)}</pre></div> : null}<DialogFooter><Button type="button" onClick={onClose}>{i18nText("actions.close", {}, "common")}</Button></DialogFooter></DialogContent></Dialog>; }
