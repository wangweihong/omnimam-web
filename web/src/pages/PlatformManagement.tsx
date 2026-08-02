import { useEffect, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ClipboardCopy, Database, Gauge, RefreshCw, Server, ShieldCheck, Wrench } from "lucide-react";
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
import { useToast } from "../components/ToastViewport";
import { formatDateTime, getLocalizedErrorMessage, translate as i18nText } from "../i18n";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, StatusBadge, Textarea } from "../components/ui";
import { DataTable, ListEmptyState, ListErrorState, ListFilterBar, ListPage, ListPagination, ListSearch, ListSelectFilter, ListToolbar, type DataTableColumn } from "../components/ui/list-system";
import styles from "./PlatformManagement.module.css";

export interface PlatformPermissions {
  canReadOverview: boolean;
  canReadAuthConfig: boolean;
  canManageAuthConfig: boolean;
  canReadAudit: boolean;
}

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
  const [error, setError] = useState<unknown>(null);
  const schema = z.object({ registration_mode: z.enum(["OPEN", "ADMIN_APPROVAL"]), password_policy: jsonSchema(), login_failure_policy: jsonSchema(), online_presence_window_seconds: z.number().int().min(1), access_token_lifetime: z.number().int().min(1), refresh_token_lifetime: z.number().int().min(1), resource_version: z.number().int().min(0) });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  async function load() {
    setError(null);
    try { const next = unwrap(await get_platform_auth_config()); setConfig(next); form.reset({ registration_mode: next.registration_mode, password_policy: JSON.stringify(next.password_policy, null, 2), login_failure_policy: JSON.stringify(next.login_failure_policy, null, 2), online_presence_window_seconds: next.online_presence_window_seconds, access_token_lifetime: next.access_token_lifetime, refresh_token_lifetime: next.refresh_token_lifetime, resource_version: next.resource_version }); } catch (loadError) { setError(loadError); }
  }

  useEffect(() => { void load(); }, []);

  async function submit(values: z.infer<typeof schema>) {
    try {
      const next = unwrap(await replace_platform_auth_config({ registration_mode: values.registration_mode, password_policy: JSON.parse(values.password_policy) as Record<string, unknown>, login_failure_policy: JSON.parse(values.login_failure_policy) as Record<string, unknown>, online_presence_window_seconds: values.online_presence_window_seconds, access_token_lifetime: values.access_token_lifetime, refresh_token_lifetime: values.refresh_token_lifetime, resource_version: values.resource_version }));
      setConfig(next);
      form.reset({ registration_mode: next.registration_mode, password_policy: JSON.stringify(next.password_policy, null, 2), login_failure_policy: JSON.stringify(next.login_failure_policy, null, 2), online_presence_window_seconds: next.online_presence_window_seconds, access_token_lifetime: next.access_token_lifetime, refresh_token_lifetime: next.refresh_token_lifetime, resource_version: next.resource_version });
      toast.success(i18nText("toast.saved", {}, "platform-management"));
    } catch (saveError) { setError(saveError); }
  }

  return <PageFrame title="authConfigTitle" description="authConfigDesc"><Card><CardHeader><CardTitle>{i18nText("pages.authConfigTitle", {}, "platform-management")}</CardTitle><CardDescription>{i18nText("pages.authConfigDesc", {}, "platform-management")}</CardDescription></CardHeader><CardContent>{error ? <ListErrorState message={getLocalizedErrorMessage(error)} onRetry={() => void load()} /> : config ? <form className="grid gap-4" onSubmit={form.handleSubmit(submit)}><div className={styles.fieldGrid}><div className={styles.field}><Label>{i18nText("fields.registrationMode", {}, "platform-management")}</Label><Select value={form.watch("registration_mode")} disabled={!canManage} onValueChange={(value) => form.setValue("registration_mode", value as "OPEN" | "ADMIN_APPROVAL")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="OPEN">{i18nText("status.OPEN", {}, "platform-management")}</SelectItem><SelectItem value="ADMIN_APPROVAL">{i18nText("status.ADMIN_APPROVAL", {}, "platform-management")}</SelectItem></SelectContent></Select></div><ReadOnlyField label={i18nText("fields.allowRegistration", {}, "platform-management")} value={config.allow_registration ? i18nText("status.OPEN", {}, "platform-management") : i18nText("status.ADMIN_APPROVAL", {}, "platform-management")} /><Field label={i18nText("fields.presenceWindow", {}, "platform-management")} error={form.formState.errors.online_presence_window_seconds?.message}><Input type="number" disabled={!canManage} {...form.register("online_presence_window_seconds", { valueAsNumber: true })} /></Field><Field label={i18nText("fields.accessLifetime", {}, "platform-management")} error={form.formState.errors.access_token_lifetime?.message}><Input type="number" disabled={!canManage} {...form.register("access_token_lifetime", { valueAsNumber: true })} /></Field><Field label={i18nText("fields.refreshLifetime", {}, "platform-management")} error={form.formState.errors.refresh_token_lifetime?.message}><Input type="number" disabled={!canManage} {...form.register("refresh_token_lifetime", { valueAsNumber: true })} /></Field><ReadOnlyField label="Resource version" value={String(config.resource_version)} /></div><div className={styles.fieldGrid}><div className={`${styles.field} ${styles.fieldWide}`}><Label>{i18nText("fields.passwordPolicy", {}, "platform-management")}</Label><Textarea variant="code" disabled={!canManage} {...form.register("password_policy")} />{form.formState.errors.password_policy?.message ? <small>{form.formState.errors.password_policy.message}</small> : null}</div><div className={`${styles.field} ${styles.fieldWide}`}><Label>{i18nText("fields.failurePolicy", {}, "platform-management")}</Label><Textarea variant="code" disabled={!canManage} {...form.register("login_failure_policy")} />{form.formState.errors.login_failure_policy?.message ? <small>{form.formState.errors.login_failure_policy.message}</small> : null}</div></div><div className={styles.panel}><div className={styles.panelHeader}><div><h2>{i18nText("fields.hashPolicy", {}, "platform-management")}</h2><p>ARGON2ID_V1</p></div><ShieldCheck size={20} aria-hidden="true" /></div><div className={styles.metaGrid}><Meta label="Algorithm" value={config.password_hash_policy.algorithm} /><Meta label="Memory" value={`${config.password_hash_policy.memory_kib} KiB`} /><Meta label="Iterations" value={String(config.password_hash_policy.iterations)} /><Meta label="Parallelism" value={String(config.password_hash_policy.parallelism)} /></div></div><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => void load()}>{i18nText("actions.refresh", {}, "platform-management")}</Button>{canManage ? <Button type="submit" disabled={form.formState.isSubmitting}>{i18nText("actions.save", {}, "platform-management")}</Button> : null}</div></form> : <ListErrorState onRetry={() => void load()} />}</CardContent></Card></PageFrame>;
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

  async function load(nextPage = page) { setLoading(true); setError(null); try { const response = unwrap(await list_platform_audit_logs({ page_num: nextPage, page_size: pageSize, action: keyword.trim() || undefined, result: result ? result as "SUCCESS" | "FAILED" | "DENIED" : undefined })); setItems(response.items); setTotal(response.total); } catch (loadError) { setError(loadError); } finally { setLoading(false); } }
  useEffect(() => { void load(page); }, [page, pageSize, result]);
  function search() { if (page === 0) void load(0); else setPage(0); }
  async function exportLogs() { const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "omnimam-audit-logs.json"; link.click(); URL.revokeObjectURL(url); toast.success(i18nText("toast.exported", {}, "platform-management")); }

  const columns: DataTableColumn<AuditLog>[] = [{ id: "time", header: i18nText("fields.time", {}, "platform-management"), width: "minmax(160px, 1fr)", render: (row) => formatDateTime(row.created_at) }, { id: "operator", header: i18nText("fields.operator", {}, "platform-management"), width: "minmax(150px, 1fr)", render: (row) => <span className={styles.auditIdentity}><strong>{row.principal_id || row.principal_type}</strong><small>{row.actor_user_id || "-"}</small></span> }, { id: "module", header: i18nText("fields.module", {}, "platform-management"), render: (row) => `${row.source_domain} / ${row.source_module}` }, { id: "action", header: i18nText("fields.action", {}, "platform-management"), width: "minmax(220px, 1.4fr)", render: (row) => <span className={styles.code}>{row.action}</span> }, { id: "resource", header: i18nText("fields.resource", {}, "platform-management"), render: (row) => row.target_type ? `${row.target_type}${row.target_id ? ` / ${row.target_id}` : ""}` : "-" }, { id: "result", header: i18nText("fields.result", {}, "platform-management"), render: (row) => <StatusBadge value={row.result} label={i18nText(`status.${row.result}`, {}, "platform-management")} /> }, { id: "request", header: i18nText("fields.requestId", {}, "platform-management"), render: (row) => <span className={styles.code}>{row.request_id || "-"}</span> }];

  return <PageFrame title="auditTitle" description="auditDesc"><ListPage aria-label={i18nText("pages.auditTitle", {}, "platform-management")} toolbar={<ListToolbar search={<ListSearch value={keyword} onChange={(event) => setKeyword(event.target.value)} onSearch={search} placeholder={i18nText("fields.action", {}, "platform-management")} aria-label={i18nText("fields.action", {}, "platform-management")} />} filters={<ListFilterBar><ListSelectFilter label={i18nText("fields.result", {}, "platform-management")} value={result || "__all"} onValueChange={(value) => { setResult(value === "__all" ? "" : value); setPage(0); }} options={[["__all", i18nText("states.all", {}, "common")], ["SUCCESS", i18nText("status.SUCCESS", {}, "platform-management")], ["FAILED", i18nText("status.FAILED", {}, "platform-management")], ["DENIED", i18nText("status.DENIED", {}, "platform-management")]]} /></ListFilterBar>} utilityActions={<Button variant="outline" size="icon" type="button" aria-label={i18nText("actions.refresh", {}, "platform-management")} title={i18nText("actions.refresh", {}, "platform-management")} disabled={loading} onClick={() => void load(page)}><RefreshCw className={loading ? "animate-spin" : ""} /></Button>} primaryActions={<Button variant="outline" type="button" onClick={() => void exportLogs()}><ClipboardCopy />{i18nText("actions.export", {}, "platform-management")}</Button>} />} pagination={<ListPagination pagination={{ page, pageSize, total }} itemCount={items.length} loading={loading} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}><DataTable aria-label={i18nText("pages.auditTitle", {}, "platform-management")} rows={items} columns={columns} getRowId={(row) => row.id} getRowLabel={(row) => row.action} onRowClick={(row) => { void get_platform_audit_log({ audit_log_id: row.id }).then((value) => setDetail(unwrap(value))).catch(setError); }} loading={loading} errorState={error ? <ListErrorState message={getLocalizedErrorMessage(error)} onRetry={() => void load(page)} /> : undefined} emptyState={<ListEmptyState title={i18nText("empty", {}, "platform-management")} />} minWidth={1180} /></ListPage><AuditDetailDialog audit={detail} onClose={() => setDetail(null)} /></PageFrame>;
}

export function PlatformComingSoonPage({ module }: { module: "infrastructure" | "services" | "storage" | "maintenance" }) {
  const icons = { infrastructure: Server, services: Gauge, storage: Database, maintenance: Wrench };
  const Icon = icons[module];
  return <section className={styles.root}><div className={styles.placeholder}><div><Icon size={32} aria-hidden="true" /><h2>{i18nText(`nav.${module}`, {}, "platform-management")}</h2><StatusBadge value="unknown" label={i18nText("pages.placeholderStatus", {}, "platform-management")} /><p>{i18nText(`pages.${module}Desc`, {}, "platform-management")}</p></div></div></section>;
}

function PageFrame({ title, description, children }: { title: string; description: string; children: ReactNode }) { return <section className={styles.root}><section className={styles.hero}><div className={styles.heroCopy}><p className={styles.heroKicker}>PLATFORM MANAGEMENT</p><h1>{i18nText(`pages.${title}`, {}, "platform-management")}</h1><p>{i18nText(`pages.${description}`, {}, "platform-management")}</p></div></section>{children}</section>; }
function Meta({ label, value }: { label: string; value: string }) { return <div className={styles.metaItem}><span>{label}</span><strong>{value}</strong></div>; }
function ReadOnlyField({ label, value }: { label: string; value: string }) { return <div className={styles.field}><Label>{label}</Label><Input value={value} readOnly /></div>; }
function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) { return <div className={styles.field}><Label>{label}</Label>{children}{error ? <small>{error}</small> : null}</div>; }
function jsonSchema() { return z.string().refine((value) => { try { return Boolean(value.trim()) && typeof JSON.parse(value) === "object"; } catch { return false; } }, "Enter a valid JSON object"); }
function formatUptime(seconds: number) { const days = Math.floor(seconds / 86400); const hours = Math.floor((seconds % 86400) / 3600); const minutes = Math.floor((seconds % 3600) / 60); return days ? `${days}d ${hours}h` : `${hours}h ${minutes}m`; }
function unwrap<T extends object>(value: T): Exclude<T, { code: string; value: unknown }> { if ("code" in value && "value" in value) { const error = value as { code: string; message?: string }; throw new Error(error.message || error.code); } return value as Exclude<T, { code: string; value: unknown }>; }

function AuditDetailDialog({ audit, onClose }: { audit: AuditLog | null; onClose: () => void }) { return <Dialog open={Boolean(audit)} onOpenChange={(open) => !open && onClose()}><DialogContent variant="panel"><DialogHeader><DialogTitle>{i18nText("detail.title", {}, "platform-management")}</DialogTitle><DialogDescription>{audit?.action}</DialogDescription></DialogHeader>{audit ? <div className="grid gap-4"><div className={styles.metaGrid}><Meta label={i18nText("detail.source", {}, "platform-management")} value={`${audit.source_domain} / ${audit.source_module}`} /><Meta label={i18nText("detail.target", {}, "platform-management")} value={`${audit.target_type || "-"}${audit.target_id ? ` / ${audit.target_id}` : ""}`} /><Meta label={i18nText("detail.result", {}, "platform-management")} value={i18nText(`status.${audit.result}`, {}, "platform-management")} /><Meta label={i18nText("detail.request", {}, "platform-management")} value={audit.request_id || "-"} /></div><pre className={styles.jsonValue}>{JSON.stringify(audit.detail || {}, null, 2)}</pre></div> : null}<DialogFooter><Button type="button" onClick={onClose}>{i18nText("actions.close", {}, "common")}</Button></DialogFooter></DialogContent></Dialog>; }
