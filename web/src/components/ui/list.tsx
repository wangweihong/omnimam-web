import * as React from "react"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "./button"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"
import { useTranslation } from "react-i18next"
import styles from "./list-toolbar.module.css"

type ListOption = readonly [value: string, label: React.ReactNode]

/** @deprecated Use the components from ./list-system for new list migrations. */

function ListShell({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="list-shell" className={cn("list-shell", className)} {...props} />
}

function ListToolbar({
  className,
  controlsClassName,
  leading,
  leadingClassName,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  controlsClassName?: string
  leading?: React.ReactNode
  leadingClassName?: string
}) {
  return (
    <div data-slot="list-toolbar" className={cn(styles.toolbar, className)} {...props}>
      <div className={cn(styles.leading, leadingClassName)}>{leading}</div>
      <div className={cn(styles.controls, controlsClassName)}>{children}</div>
    </div>
  )
}

function ListSearchField({
  className,
  inputClassName,
  variant = "toolbar",
  "aria-label": ariaLabel,
  ...props
}: React.ComponentProps<typeof Input> & { inputClassName?: string }) {
  const { t } = useTranslation("common")
  return (
    <div data-slot="list-search-field" className={cn(styles.searchField, className)}>
      <Search aria-hidden="true" />
      <Input variant={variant} className={cn("pl-8", inputClassName)} aria-label={ariaLabel || t("list.search")} {...props} />
    </div>
  )
}

function ListSelectFilter({
  id,
  label,
  value,
  onValueChange,
  options,
  disabled,
  className,
  triggerClassName,
}: {
  id?: string
  label: React.ReactNode
  value: string
  onValueChange: (value: string) => void
  options: readonly ListOption[]
  disabled?: boolean
  className?: string
  triggerClassName?: string
}) {
  const generatedId = React.useId()
  const labelId = `${id || generatedId}-label`

  return (
    <div data-slot="list-select-filter" className={cn(styles.selectFilter, className)}>
      <span id={labelId}>{label}</span>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger
          variant="toolbar"
          aria-labelledby={labelId}
          className={cn("min-w-34 max-[720px]:flex-1", triggerClassName)}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([optionValue, optionLabel]) => (
            <SelectItem key={optionValue} value={optionValue}>{optionLabel}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function ListTableViewport({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="list-table-viewport" className={cn("list-table-viewport", className)} {...props} />
}

function ListPagination({
  total,
  itemCount,
  pageIndex,
  pageSize,
  pageCount,
  loading = false,
  pageSizeOptions = [10, 20, 50, 100],
  onPageChange,
  onPageSizeChange,
  className,
}: {
  total: number
  itemCount: number
  pageIndex: number
  pageSize: number
  pageCount: number
  loading?: boolean
  pageSizeOptions?: readonly number[]
  onPageChange: (pageIndex: number) => void
  onPageSizeChange: (pageSize: number) => void
  className?: string
}) {
  const { t } = useTranslation("common")
  const labelId = React.useId()
  const start = total === 0 ? 0 : pageIndex * pageSize + 1
  const end = Math.min(total, pageIndex * pageSize + itemCount)
  const visiblePage = total === 0 ? 0 : pageIndex + 1
  const visiblePageCount = total === 0 ? 0 : pageCount

  return (
    <div data-slot="list-pagination" className={cn("list-pagination", className)}>
      <span>{loading ? t("list.loading") : t("list.showing", { start, end })}</span>
      <span>{t("list.total", { total })}</span>
      <ListSelectFilter
        id={labelId}
        label={t("list.perPage")}
        value={String(pageSize)}
        onValueChange={(value) => onPageSizeChange(Number(value))}
        options={pageSizeOptions.map((option) => [String(option), t("list.items", { count: option })] as const)}
        disabled={loading}
        className="list-page-size"
        triggerClassName="list-page-size-trigger"
      />
      <span>{t("list.page", { page: visiblePage, total: visiblePageCount })}</span>
      <div className="list-pagination-actions">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" type="button" aria-label={t("list.previous")} onClick={() => onPageChange(pageIndex - 1)} disabled={loading || pageIndex <= 0 || total === 0}>
              <ChevronLeft />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("list.previous")}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" type="button" aria-label={t("list.next")} onClick={() => onPageChange(pageIndex + 1)} disabled={loading || pageIndex >= pageCount - 1 || total === 0}>
              <ChevronRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t("list.next")}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}

export {
  ListPagination,
  ListSearchField,
  ListSelectFilter,
  ListShell,
  ListTableViewport,
  ListToolbar,
}
