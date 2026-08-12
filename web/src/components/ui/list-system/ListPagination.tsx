import * as React from "react"
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { Button } from "../button"
import { IconButton } from "../icon-button"
import { Input } from "../input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../select"
import type { PaginationState } from "./types"
import styles from "./list-system.module.css"

interface ListPaginationProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children" | "onChange"> {
  pagination: PaginationState
  itemCount: number
  loading?: boolean
  pageSizeOptions?: readonly PaginationState["pageSize"][]
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: PaginationState["pageSize"]) => void
}

function clampPage(page: number, pageCount: number) {
  if (pageCount <= 1) return 0
  return Math.min(Math.max(0, page), pageCount - 1)
}

function ListPagination({
  pagination,
  itemCount,
  loading = false,
  pageSizeOptions = [20, 50, 100],
  onPageChange,
  onPageSizeChange,
  className,
  ...props
}: ListPaginationProps) {
  const { t, i18n } = useTranslation("common")
  const pageSizeLabelId = React.useId()
  const pageCount = Math.max(1, Math.ceil(pagination.total / pagination.pageSize))
  const currentPage = clampPage(pagination.page, pageCount)
  const [draftPage, setDraftPage] = React.useState(String(currentPage + 1))
  const start = pagination.total === 0 || itemCount === 0 ? 0 : currentPage * pagination.pageSize + 1
  const end = start === 0 ? 0 : Math.min(pagination.total, start + itemCount - 1)
  const atFirstPage = currentPage <= 0 || pagination.total === 0
  const atLastPage = currentPage >= pageCount - 1 || pagination.total === 0
  const formatter = React.useMemo(() => new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language), [i18n.language, i18n.resolvedLanguage])

  React.useEffect(() => {
    setDraftPage(String(currentPage + 1))
  }, [currentPage])

  function commitDraftPage() {
    const parsed = Number.parseInt(draftPage, 10)
    if (Number.isNaN(parsed)) {
      setDraftPage(String(currentPage + 1))
      return
    }
    onPageChange(clampPage(parsed - 1, pageCount))
  }

  return (
    <div data-slot="list-pagination" className={cn(styles.pagination, className)} {...props}>
      <div className={styles.paginationSummary}>
        <span>{loading ? t("list.loading") : t("list.range", { start: formatter.format(start), end: formatter.format(end), total: formatter.format(pagination.total) })}</span>
        <div className={styles.pageSizeControl}>
          <span id={pageSizeLabelId}>{t("list.perPage")}</span>
          <Select value={String(pagination.pageSize)} onValueChange={(value) => onPageSizeChange(Number(value) as PaginationState["pageSize"])} disabled={loading}>
            <SelectTrigger size="compact" variant="toolbar" aria-labelledby={pageSizeLabelId} className={styles.pageSizeTrigger}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((option) => (
                <SelectItem key={option} value={String(option)}>{t("list.items", { count: option })}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className={styles.paginationControls}>
        <IconButton size="table" label={t("list.firstPage")} tooltip={t("list.firstPage")} disabled={loading || atFirstPage} onClick={() => onPageChange(0)}>
          <ChevronsLeft />
        </IconButton>
        <IconButton size="table" label={t("list.previous")} tooltip={t("list.previous")} disabled={loading || atFirstPage} onClick={() => onPageChange(currentPage - 1)}>
          <ChevronLeft />
        </IconButton>
        <div className={styles.pageJump}>
          <span>{t("list.pagePrefix")}</span>
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            variant="compact"
            value={draftPage}
            aria-label={t("list.pageInput")}
            disabled={loading || pagination.total === 0}
            className={styles.pageInput}
            onChange={(event) => {
              if (/^\d*$/.test(event.target.value)) setDraftPage(event.target.value)
            }}
            onBlur={commitDraftPage}
            onKeyDown={(event) => {
              if (event.key === "Enter") commitDraftPage()
            }}
          />
          <span>{t("list.pageTotal", { total: pageCount })}</span>
          <Button type="button" variant="ghost" size="table" disabled={loading || pagination.total === 0} className={styles.jumpButton} onClick={commitDraftPage}>
            {t("list.jump")}
          </Button>
        </div>
        <IconButton size="table" label={t("list.next")} tooltip={t("list.next")} disabled={loading || atLastPage} onClick={() => onPageChange(currentPage + 1)}>
          <ChevronRight />
        </IconButton>
        <IconButton size="table" label={t("list.lastPage")} tooltip={t("list.lastPage")} disabled={loading || atLastPage} onClick={() => onPageChange(pageCount - 1)}>
          <ChevronsRight />
        </IconButton>
      </div>
    </div>
  )
}

export { ListPagination, clampPage }
export type { ListPaginationProps }
