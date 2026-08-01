import {
  AlertTriangle,
  Archive,
  Bell,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Info,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { cn } from "@/lib/utils";
import type { Notification } from "@/shared/api/generated/notification-center-client";
import { Button } from "./button";
import { IconButton, IconButtonIndicator } from "./icon-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import {
  NotificationCenterProvider,
  type NotificationFilter,
  useNotificationCenter,
  useNotificationFilterCounts,
  useNotificationInfiniteList,
  useNotificationList,
} from "./notification-center-data";
import { Tabs, TabsList, TabsTrigger } from "./tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import styles from "./notification-center.module.css";
import pageStyles from "./notification-center-page.module.css";

export { NotificationCenterProvider };

export function NotificationCenterBell({ canManage, className }: { canManage: boolean; className?: string }) {
  const { t } = useTranslation("notification-center");
  const navigate = useNavigate();
  const center = useNotificationCenter();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const list = useNotificationList(filter);
  const visible = list.data?.items ?? [];
  const actionNotifications = visible.filter((item) => item.attention_status === "action_required");
  const recentNotifications = visible.filter((item) => item.attention_status !== "action_required");

  function viewAll() {
    setOpen(false);
    navigate("/notifications");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <IconButton className={cn(styles.bellButton, className)} label={t("bell")} tooltip={false}>
              <Bell />
              {center.unreadCount > 0 ? (
                <span className={styles.badge}>{center.unreadCount > 99 ? "99+" : center.unreadCount}</span>
              ) : null}
              {center.criticalCount > 0 ? <IconButtonIndicator /> : null}
            </IconButton>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("bell")}</TooltipContent>
      </Tooltip>

      <DialogContent
        variant="drawer"
        showCloseButton={false}
        overlayClassName={styles.overlay}
        className={styles.drawer}
      >
        <DialogHeader orientation="horizontal" className={styles.drawerHeader}>
          <div className={styles.drawerHeading}>
            <DialogTitle className={cn(styles.drawerTitle, "text-[var(--font-size-xl)] leading-tight font-semibold text-[var(--notification-foreground)]")}>{t("title")}</DialogTitle>
            <DialogDescription className={cn(styles.drawerDescription, "text-[var(--font-size-sm)] text-[var(--notification-muted)]")}>
              {t("unreadSummary", { unread: center.unreadCount, action: center.actionRequiredCount })}
            </DialogDescription>
          </div>
          <div className={styles.headerActions}>
            {canManage ? (
              <Button variant="ghost" surface="notification" size="sm" onClick={center.markAllRead} disabled={center.countPending || center.isUpdating || center.unreadCount === 0}>
                {t("readAll")}
              </Button>
            ) : null}
            <Tooltip>
              <TooltipTrigger asChild>
                <DialogClose asChild>
                  <Button variant="ghost" surface="notification" size="icon-lg" aria-label={t("closeDrawer")}>
                    <X />
                  </Button>
                </DialogClose>
              </TooltipTrigger>
              <TooltipContent>{t("closeDrawer")}</TooltipContent>
            </Tooltip>
          </div>
        </DialogHeader>

        <Tabs value={filter} onValueChange={(value) => setFilter(value as NotificationFilter)} className={cn(styles.tabs, "block gap-0 border-[var(--notification-border)] bg-[var(--notification-drawer-background)]")}>
          <TabsList variant="line" className={cn(styles.tabList, "h-auto w-full justify-start gap-[7px] bg-transparent p-0 px-4 pb-3")}>
            {(["all", "unread", "action", "system"] as NotificationFilter[]).map((value) => (
              <TabsTrigger className={cn(styles.tab, "h-8 flex-none rounded-full px-[11px] py-[7px] text-[var(--font-size-base)] text-[var(--notification-tab-foreground)] data-active:border-[var(--notification-active-border)] data-active:bg-[var(--notification-active-background)] data-active:text-[var(--notification-on-accent)]")} value={value} onClick={() => setFilter(value)} key={value}>{t(`filters.${value}`)}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className={styles.feed}>
          <div className={styles.summaryCard}>
            <div>
              <strong>{t("inboxActivity")}</strong>
              <span>{t("inboxActivityDetail", { unread: center.unreadCount, action: center.actionRequiredCount })}</span>
            </div>
            <span className={cn(styles.statusPulse, center.criticalCount > 0 && styles.statusPulseCritical)} aria-hidden="true" />
          </div>

          {list.isPending ? <NotificationLoading /> : null}
          {list.isError ? <NotificationError onRetry={() => void list.refetch()} /> : null}
          {list.isSuccess && visible.length === 0 ? <NotificationEmpty /> : null}
          {list.isSuccess && actionNotifications.length > 0 ? (
            <NotificationGroup title={t("groups.action")} count={actionNotifications.length}>
              {actionNotifications.map((item) => <NotificationCard key={item.id} item={item} canManage={canManage} compact />)}
            </NotificationGroup>
          ) : null}
          {list.isSuccess && recentNotifications.length > 0 ? (
            <NotificationGroup title={t("groups.recent")} trailing={t("groups.today")}>
              {recentNotifications.map((item) => <NotificationCard key={item.id} item={item} canManage={canManage} compact />)}
            </NotificationGroup>
          ) : null}
        </div>

        <footer className={styles.drawerFooter}>
          <Button className={cn(styles.viewAllButton, "bg-transparent text-[var(--notification-link-foreground)] hover:bg-[var(--notification-active-background)] hover:text-[var(--notification-foreground)]")} variant="ghost" onClick={viewAll}>
            {t("viewAll")} <ChevronRight />
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
}

export function NotificationCenterPage({ canManage }: { canManage: boolean }) {
  const { t, i18n } = useTranslation("notification-center");
  const navigate = useNavigate();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const list = useNotificationInfiniteList(filter);
  const filterCounts = useNotificationFilterCounts();
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const notifications = list.data?.pages.flatMap((page) => page.items) ?? [];
  const groups = groupNotificationsByDate(notifications, i18n.language, t);
  const pageFilters: NotificationFilter[] = ["all", "unread", "action", "task", "canvas", "system", "archived"];

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !list.hasNextPage || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !list.isFetchingNextPage) void list.fetchNextPage();
    }, { rootMargin: "240px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [list.fetchNextPage, list.hasNextPage, list.isFetchingNextPage]);

  return (
    <section className={pageStyles.pageRoot}>
      <div className={pageStyles.pageShell}>
        <header className={pageStyles.pageHeader}>
          <div>
            <h1>{t("allNotifications")}</h1>
            <p>{t("description")}</p>
          </div>
          <Button variant="outline" onClick={() => navigate("/dashboard")}>{t("back")}</Button>
        </header>

        <div className={pageStyles.pageGrid}>
          <aside className={pageStyles.pageFilter} aria-label={t("title")}>
            {pageFilters.map((value) => (
              <button
                type="button"
                className={cn(pageStyles.filterItem, filter === value && pageStyles.filterItemSelected)}
                aria-label={t(`filters.${value}`)}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                key={value}
              >
                <span>{t(`filters.${value}`)}</span>
                <span>{filterCounts[value]}</span>
              </button>
            ))}
          </aside>

          <main className={pageStyles.pageList}>
            {list.isPending ? <NotificationLoading /> : null}
            {list.isError ? <NotificationError onRetry={() => void list.refetch()} /> : null}
            {list.isSuccess && notifications.length === 0 ? <NotificationEmpty /> : null}
            {list.isSuccess ? groups.map((group) => (
              <NotificationGroup title={group.label} count={group.items.length} key={group.key}>
                {group.items.map((item) => <NotificationCard key={item.id} item={item} canManage={canManage} />)}
              </NotificationGroup>
            )) : null}
            {list.isFetchingNextPage ? <div className={styles.loadMoreStatus} role="status" aria-label={t("loading")}><LoaderCircle className="spin" /></div> : null}
            <div className={styles.loadMoreSentinel} ref={loadMoreRef} aria-hidden="true" />
          </main>
        </div>
      </div>
    </section>
  );
}

function NotificationCard({ item, canManage, compact = false }: { item: Notification; canManage: boolean; compact?: boolean }) {
  const { t } = useTranslation("notification-center");
  const navigate = useNavigate();
  const center = useNotificationCenter();
  const Icon = severityIcons[item.severity];
  const isUnread = item.inbox_status === "unread";
  const isArchived = item.inbox_status === "archived";

  function openNotification() {
    if (isUnread && canManage) center.markRead(item.id);
  }

  function onCardKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openNotification();
    }
  }

  function navigateToTarget() {
    if (isUnread && canManage) center.markRead(item.id);
    if (item.action_path) navigate(item.action_path);
  }

  return (
    <article
      className={cn(styles.notification, compact && styles.notificationCompact)}
      data-unread={isUnread}
      tabIndex={0}
      onClick={openNotification}
      onKeyDown={onCardKeyDown}
    >
      <span className={styles.notificationIcon} data-tone={item.severity}><Icon /></span>
      <div className={styles.notificationBody}>
        <div className={styles.notificationTitle}>
          <strong>{item.title}</strong>
          <span>{formatRelativeTime(item.last_occurred_at, t)}</span>
        </div>
        <p>{item.content}</p>
        <div className={styles.notificationMeta}>
          <span className={styles.categoryTag}>{t(`categories.${item.category}`)}</span>
          <span>{t(`sourceTypes.${item.source_type}`)}</span>
          {item.occurrence_count > 1 ? <span>{t("meta.occurrences", { count: item.occurrence_count })}</span> : null}
          {item.attention_status !== "informational" ? (
            <span className={styles.attentionTag}>{t(`attention.${item.attention_status}`)}</span>
          ) : null}
        </div>
        <div className={styles.notificationActions} onClick={(event) => event.stopPropagation()}>
          {item.action_path ? (
            <Button variant="secondary" surface="notification" size="xs" onClick={navigateToTarget} disabled={center.isUpdating}>
              {t(actionLabel(item))}
            </Button>
          ) : null}
          {canManage && item.inbox_status === "read" ? (
            <Button variant="outline" surface="notification" size="xs" onClick={() => center.markUnread(item.id)} disabled={center.isUpdating}>{t("actions.markUnread")}</Button>
          ) : null}
          {canManage ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  surface="notification"
                  size="icon-xs"
                  aria-label={t(isArchived ? "actions.unarchive" : "actions.archive")}
                  disabled={center.isUpdating}
                  onClick={() => isArchived ? center.unarchiveNotification(item.id) : center.archiveNotification(item.id)}
                >
                  {isArchived ? <RotateCcw /> : <Archive />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t(isArchived ? "actions.unarchive" : "actions.archive")}</TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function NotificationGroup({ title, count, trailing, children }: { title: string; count?: number; trailing?: string; children: ReactNode }) {
  return (
    <section className={styles.notificationGroup}>
      <div className={styles.groupTitle}><span>{title}</span><span>{count ?? trailing}</span></div>
      {children}
    </section>
  );
}

function NotificationLoading() {
  const { t } = useTranslation("notification-center");
  return <div className={styles.emptyState} role="status"><LoaderCircle className="spin" /><strong>{t("loading")}</strong></div>;
}

function NotificationError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation("notification-center");
  return (
    <div className={styles.emptyState} role="alert">
      <CircleAlert />
      <strong>{t("errors.loadFailed")}</strong>
      <Button variant="outline" surface="notification" size="sm" onClick={onRetry}><RefreshCw />{t("errors.retry")}</Button>
    </div>
  );
}

function NotificationEmpty() {
  const { t } = useTranslation("notification-center");
  return (
    <div className={styles.emptyState}>
      <Bell />
      <strong>{t("empty.title")}</strong>
      <span>{t("empty.description")}</span>
    </div>
  );
}

function actionLabel(item: Notification) {
  if (item.source_type === "atomic_task") return "actions.viewTask";
  if (item.source_type === "canvas_run") return "actions.viewCanvas";
  return "actions.viewDetails";
}

function formatRelativeTime(occurredAt: string, t: (key: string, options?: Record<string, unknown>) => string) {
  const elapsed = Date.now() - Date.parse(occurredAt);
  if (!Number.isFinite(elapsed) || elapsed < 60_000) return t("time.justNow");
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return t("time.minutes", { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("time.hours", { count: hours });
  return t("time.days", { count: Math.floor(hours / 24) });
}

function groupNotificationsByDate(
  notifications: Notification[],
  locale: string,
  t: (key: string, options?: Record<string, unknown>) => string,
) {
  const today = startOfDay(new Date());
  const groups = new Map<string, { key: string; label: string; items: Notification[] }>();
  notifications.forEach((item) => {
    const occurred = new Date(item.last_occurred_at);
    const day = startOfDay(occurred);
    const key = Number.isNaN(day.getTime()) ? "unknown" : day.toISOString();
    const dayOffset = Math.round((today.getTime() - day.getTime()) / 86_400_000);
    const label = dayOffset === 0
      ? t("groups.today")
      : dayOffset === 1
        ? t("groups.yesterday")
        : Number.isNaN(day.getTime())
          ? t("groups.earlier")
          : new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(occurred);
    const group = groups.get(key) ?? { key, label, items: [] };
    group.items.push(item);
    groups.set(key, group);
  });
  return [...groups.values()];
}

function startOfDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

const severityIcons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  critical: CircleAlert,
};
