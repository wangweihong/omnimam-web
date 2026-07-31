import {
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { useToast } from "@/components/ToastViewport";
import { ApiError } from "@/shared/api/client";
import {
  archive_notification,
  get_notification_unread_count,
  list_notifications,
  read_all_notifications,
  read_notification,
  unarchive_notification,
  unread_notification,
  type ErrorResponse,
  type ListNotificationsParams,
  type Notification,
  type NotificationBulkActionSummary,
  type NotificationListResponse,
  type NotificationUnreadCount,
} from "@/shared/api/generated/notification-center-client";
import { queryKeys } from "@/shared/query-keys";

export type NotificationFilter = "all" | "unread" | "action" | "system" | "task" | "canvas" | "archived";

interface NotificationCenterContextValue {
  unreadCount: number;
  actionRequiredCount: number;
  criticalCount: number;
  countPending: boolean;
  isUpdating: boolean;
  markRead: (id: string) => void;
  markUnread: (id: string) => void;
  markAllRead: () => void;
  archiveNotification: (id: string) => void;
  unarchiveNotification: (id: string) => void;
}

type InboxAction =
  | { type: "read" | "unread" | "archive" | "unarchive"; id: string }
  | { type: "readAll" };

const NotificationCenterContext = createContext<NotificationCenterContextValue | null>(null);
const pageSize = 20;
const totalFilters = ["all", "task", "canvas", "system", "archived"] as const;
const emptyCount: NotificationUnreadCount = {
  unread_count: 0,
  critical_count: 0,
  action_required_count: 0,
  resource_version: 0,
  updated_at: "",
};

export function NotificationCenterProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation("notification-center");
  const toast = useToast();
  const queryClient = useQueryClient();
  const countQuery = useQuery({
    queryKey: queryKeys.notifications.count,
    queryFn: async () => unwrapResponse<NotificationUnreadCount>(await get_notification_unread_count()),
  });
  const mutation = useMutation<Notification | NotificationBulkActionSummary, Error, InboxAction>({
    mutationFn: runInboxAction,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.notifications.root });
    },
    onError: (error) => toast.error(t("errors.updateFailed"), error),
  });
  const count = countQuery.data ?? emptyCount;

  function mutate(action: InboxAction) {
    if (!mutation.isPending) mutation.mutate(action);
  }

  const value = useMemo<NotificationCenterContextValue>(() => ({
    unreadCount: count.unread_count,
    actionRequiredCount: count.action_required_count,
    criticalCount: count.critical_count,
    countPending: countQuery.isPending,
    isUpdating: mutation.isPending,
    markRead: (id) => mutate({ type: "read", id }),
    markUnread: (id) => mutate({ type: "unread", id }),
    markAllRead: () => mutate({ type: "readAll" }),
    archiveNotification: (id) => mutate({ type: "archive", id }),
    unarchiveNotification: (id) => mutate({ type: "unarchive", id }),
  }), [count, countQuery.isPending, mutation.isPending]);

  return <NotificationCenterContext.Provider value={value}>{children}</NotificationCenterContext.Provider>;
}

export function useNotificationCenter() {
  const value = useContext(NotificationCenterContext);
  if (!value) throw new Error("Notification Center components must be rendered inside NotificationCenterProvider");
  return value;
}

export function useNotificationList(filter: NotificationFilter) {
  const params = notificationListParams(filter, 0, pageSize);
  return useQuery({
    queryKey: queryKeys.notifications.list(params),
    queryFn: async () => unwrapResponse<NotificationListResponse>(await list_notifications(params)),
  });
}

export function useNotificationInfiniteList(filter: NotificationFilter) {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications.infiniteList(filter),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const params = notificationListParams(filter, pageParam, pageSize);
      return unwrapResponse<NotificationListResponse>(await list_notifications(params));
    },
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((total, page) => total + page.items.length, 0);
      return loaded < lastPage.total ? pages.length : undefined;
    },
  });
}

export function useNotificationFilterCounts() {
  const center = useNotificationCenter();
  const totals = useQueries({
    queries: totalFilters.map((filter) => {
      const params = notificationListParams(filter, 0, 1);
      return {
        queryKey: queryKeys.notifications.list(params),
        queryFn: async () => unwrapResponse<NotificationListResponse>(await list_notifications(params)),
      };
    }),
  });

  return {
    all: totals[0].data?.total ?? 0,
    unread: center.unreadCount,
    action: center.actionRequiredCount,
    task: totals[1].data?.total ?? 0,
    canvas: totals[2].data?.total ?? 0,
    system: totals[3].data?.total ?? 0,
    archived: totals[4].data?.total ?? 0,
  } satisfies Record<NotificationFilter, number>;
}

function notificationListParams(filter: NotificationFilter, pageNum: number, size: number): ListNotificationsParams {
  const params: ListNotificationsParams = {
    page_num: pageNum,
    page_size: size,
    sort_field: "last_occurred_at",
    sort_order: "desc",
  };
  if (filter === "archived") return { ...params, inbox_statuses: "archived" };

  params.inbox_statuses = filter === "unread" ? "unread" : "unread,read";
  if (filter === "action") params.attention_statuses = "action_required";
  if (filter === "system" || filter === "task" || filter === "canvas") params.categories = filter;
  return params;
}

async function runInboxAction(action: InboxAction): Promise<Notification | NotificationBulkActionSummary> {
  if (action.type === "readAll") {
    return unwrapResponse<NotificationBulkActionSummary>(await read_all_notifications({}));
  }
  if (action.type === "read") return unwrapResponse<Notification>(await read_notification({ notification_id: action.id }));
  if (action.type === "unread") return unwrapResponse<Notification>(await unread_notification({ notification_id: action.id }));
  if (action.type === "archive") return unwrapResponse<Notification>(await archive_notification({ notification_id: action.id }));
  return unwrapResponse<Notification>(await unarchive_notification({ notification_id: action.id }));
}

function unwrapResponse<T>(value: T | ErrorResponse): T {
  if (isErrorResponse(value)) throw new ApiError(200, value);
  return value;
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  return Boolean(value && typeof value === "object" && "code" in value && "value" in value && "retryable" in value);
}
