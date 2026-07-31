import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { ToastProvider } from "@/components/ToastViewport";
import { i18nReady, setLanguagePreference } from "@/i18n";
import type { Notification } from "@/shared/api/generated/notification-center-client";
import { TooltipProvider } from "./tooltip";
import {
  NotificationCenterBell,
  NotificationCenterPage,
  NotificationCenterProvider,
} from "./notification-center";

const api = vi.hoisted(() => ({
  list: vi.fn(),
  count: vi.fn(),
  read: vi.fn(),
  unread: vi.fn(),
  readAll: vi.fn(),
  archive: vi.fn(),
  unarchive: vi.fn(),
}));

vi.mock("@/shared/api/generated/notification-center-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/shared/api/generated/notification-center-client")>();
  return {
    ...actual,
    list_notifications: api.list,
    get_notification_unread_count: api.count,
    read_notification: api.read,
    unread_notification: api.unread,
    read_all_notifications: api.readAll,
    archive_notification: api.archive,
    unarchive_notification: api.unarchive,
  };
});

let records: Notification[] = [];

describe("Notification Center API integration", () => {
  afterEach(cleanup);

  beforeEach(async () => {
    await i18nReady;
    await setLanguagePreference("zh-CN");
    records = notificationFixtures();
    api.list.mockReset().mockImplementation(async (params: Record<string, unknown>) => listResponse(params));
    api.count.mockReset().mockImplementation(async () => countResponse());
    api.read.mockReset().mockImplementation(async ({ notification_id }: { notification_id: string }) => updateRecord(notification_id, "read"));
    api.unread.mockReset().mockImplementation(async ({ notification_id }: { notification_id: string }) => updateRecord(notification_id, "unread"));
    api.archive.mockReset().mockImplementation(async ({ notification_id }: { notification_id: string }) => updateRecord(notification_id, "archive"));
    api.unarchive.mockReset().mockImplementation(async ({ notification_id }: { notification_id: string }) => updateRecord(notification_id, "unarchive"));
    api.readAll.mockReset().mockImplementation(async () => {
      records.filter((item) => item.inbox_status === "unread").forEach((item) => updateRecord(item.id, "read"));
      return { affected_count: 6, ...countResponse() };
    });
  });

  it("loads the drawer from REST, applies server filters, and marks all notifications read", async () => {
    renderNotificationCenter(<NotificationCenterBell canManage />);

    fireEvent.click(screen.getByRole("button", { name: "打开通知中心" }));
    expect(await screen.findByRole("heading", { name: "通知中心" })).toBeInTheDocument();
    expect(await screen.findByText("6 条未读 · 2 条需要处理")).toBeInTheDocument();

    activateTab("系统");
    expect(await screen.findByText("暂无匹配通知")).toBeInTheDocument();
    expect(api.list).toHaveBeenCalledWith(expect.objectContaining({ categories: "system", inbox_statuses: "unread,read" }));

    activateTab("全部");
    fireEvent.click(screen.getByRole("button", { name: "全部已读" }));
    await waitFor(() => expect(screen.getByText("0 条未读 · 2 条需要处理")).toBeInTheDocument());
    expect(api.readAll).toHaveBeenCalledWith({});
  });

  it("archives through REST and restores the notification as read without changing attention state", async () => {
    renderNotificationCenter(<NotificationCenterPage canManage />);

    const title = await screen.findByText("素材缩略图生成失败");
    const card = title.closest("article");
    expect(card).not.toBeNull();
    fireEvent.click(within(card as HTMLElement).getByRole("button", { name: "归档" }));
    await waitFor(() => expect(screen.queryByText("素材缩略图生成失败")).not.toBeInTheDocument());
    expect(api.archive).toHaveBeenCalledWith({ notification_id: "notification-atomic-failed" });

    fireEvent.click(screen.getByRole("button", { name: "已归档" }));
    const archivedTitle = await screen.findByText("素材缩略图生成失败");
    const archivedCard = archivedTitle.closest("article");
    expect(archivedCard).not.toBeNull();
    expect(within(archivedCard as HTMLElement).getByText("需要处理")).toBeInTheDocument();
    fireEvent.click(within(archivedCard as HTMLElement).getByRole("button", { name: "取消归档" }));

    fireEvent.click(screen.getByRole("button", { name: "全部" }));
    const restoredTitle = await screen.findByText("素材缩略图生成失败");
    const restoredCard = restoredTitle.closest("article");
    expect(restoredCard).not.toBeNull();
    expect(within(restoredCard as HTMLElement).getByRole("button", { name: "标为未读" })).toBeInTheDocument();
    expect(within(restoredCard as HTMLElement).getByText("需要处理")).toBeInTheDocument();
    expect(api.unarchive).toHaveBeenCalledWith({ notification_id: "notification-atomic-failed" });
  });
});

function renderNotificationCenter(component: React.ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ToastProvider>
            <NotificationCenterProvider>{component}</NotificationCenterProvider>
          </ToastProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

function activateTab(name: string) {
  const tab = screen.getByRole("tab", { name });
  fireEvent.pointerDown(tab, { button: 0, ctrlKey: false });
  fireEvent.click(tab);
}

function listResponse(params: Record<string, unknown>) {
  const statuses = new Set(String(params.inbox_statuses || "").split(",").filter(Boolean));
  const categories = new Set(String(params.categories || "").split(",").filter(Boolean));
  const attention = new Set(String(params.attention_statuses || "").split(",").filter(Boolean));
  const pageNum = Number(params.page_num || 0);
  const pageSize = Number(params.page_size || 20);
  const filtered = records.filter((item) =>
    (!statuses.size || statuses.has(item.inbox_status)) &&
    (!categories.size || categories.has(item.category)) &&
    (!attention.size || attention.has(item.attention_status))
  );
  return { total: filtered.length, items: filtered.slice(pageNum * pageSize, (pageNum + 1) * pageSize) };
}

function countResponse() {
  const active = records.filter((item) => item.inbox_status !== "archived");
  return {
    unread_count: active.filter((item) => item.inbox_status === "unread").length,
    critical_count: active.filter((item) => item.inbox_status === "unread" && item.severity === "critical").length,
    action_required_count: active.filter((item) => item.attention_status === "action_required").length,
    resource_version: Math.max(...records.map((item) => item.resource_version)),
    updated_at: new Date().toISOString(),
  };
}

function updateRecord(id: string, action: "read" | "unread" | "archive" | "unarchive") {
  const record = records.find((item) => item.id === id);
  if (!record) throw new Error("missing notification fixture");
  const timestamp = new Date().toISOString();
  if (action === "read") Object.assign(record, { inbox_status: "read", read_at: timestamp });
  if (action === "unread") Object.assign(record, { inbox_status: "unread", read_at: null });
  if (action === "archive") Object.assign(record, { inbox_status: "archived", archived_at: timestamp });
  if (action === "unarchive") Object.assign(record, { inbox_status: "read", read_at: record.read_at || timestamp, archived_at: null });
  record.resource_version += 1;
  record.updated_at = timestamp;
  return { ...record };
}

function notificationFixtures(): Notification[] {
  return [
    fixture({ id: "notification-atomic-failed", category: "task", severity: "warning", title: "素材缩略图生成失败", content: "任务已在最终重试后失败，需要检查输入素材或执行日志。", attention_status: "action_required", source_type: "atomic_task", occurrence_count: 3, ageMinutes: 2 }),
    fixture({ id: "notification-canvas-failed", category: "canvas", severity: "error", title: "画布运行失败", content: "运行失败，未生成可用输出。", attention_status: "action_required", source_type: "canvas_run", occurrence_count: 1, ageMinutes: 18 }),
    fixture({ id: "notification-canvas-success", category: "canvas", severity: "success", title: "画布运行完成", content: "所有节点均已生成输出。", attention_status: "informational", source_type: "canvas_run", occurrence_count: 1, ageMinutes: 10 }),
    fixture({ id: "notification-canvas-partial", category: "canvas", severity: "warning", title: "画布运行部分完成", content: "部分节点未成功执行。", attention_status: "resolved", source_type: "canvas_run", occurrence_count: 2, ageMinutes: 34 }),
    fixture({ id: "notification-atomic-timeout", category: "task", severity: "error", title: "批量索引任务已超时", content: "任务超过运行时限后停止。", attention_status: "resolved", source_type: "atomic_task", occurrence_count: 1, ageMinutes: 68 }),
    fixture({ id: "notification-canvas-recovered", category: "canvas", severity: "info", title: "画布运行已恢复", content: "新的运行已成功完成。", attention_status: "resolved", source_type: "canvas_run", occurrence_count: 1, ageMinutes: 180 }),
  ];
}

function fixture(input: Pick<Notification, "id" | "category" | "severity" | "title" | "content" | "attention_status" | "source_type" | "occurrence_count"> & { ageMinutes: number }): Notification {
  const occurredAt = new Date(Date.now() - input.ageMinutes * 60_000).toISOString();
  const sourceId = `${input.source_type}-${input.id}`;
  return {
    ...input,
    notification_topic: input.source_type === "atomic_task" ? "task.atomic_task.failed" : "canvas.run.succeeded",
    inbox_status: "unread",
    source_id: sourceId,
    navigation_target: { type: "navigate", target_type: input.source_type, target_id: sourceId, view: "detail", params: {} },
    action_path: input.source_type === "atomic_task" ? `/task-center/atomic/${sourceId}` : `/canvases/${sourceId}`,
    first_occurred_at: occurredAt,
    last_occurred_at: occurredAt,
    read_at: null,
    archived_at: null,
    resolved_at: input.attention_status === "resolved" ? occurredAt : null,
    expires_at: null,
    resource_version: 1,
    created_at: occurredAt,
    updated_at: occurredAt,
  };
}
