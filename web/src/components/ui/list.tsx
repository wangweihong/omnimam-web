import * as React from "react"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "./button"
import { Input } from "./input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select"
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip"

type ListOption = readonly [value: string, label: React.ReactNode]

function ListShell({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="list-shell" className={cn("list-shell", className)} {...props} />
}

function ListToolbar({
  className,
  leading,
  children,
  ...props
}: React.ComponentProps<"div"> & { leading?: React.ReactNode }) {
  return (
    <div data-slot="list-toolbar" className={cn("list-toolbar", className)} {...props}>
      <div className="list-toolbar-leading">{leading}</div>
      <div className="list-toolbar-controls">{children}</div>
    </div>
  )
}

function ListSearchField({
  className,
  inputClassName,
  "aria-label": ariaLabel = "搜索列表",
  ...props
}: React.ComponentProps<typeof Input> & { inputClassName?: string }) {
  return (
    <div data-slot="list-search-field" className={cn("list-search-field", className)}>
      <Search aria-hidden="true" />
      <Input className={inputClassName} aria-label={ariaLabel} {...props} />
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
    <div data-slot="list-select-filter" className={cn("list-select-filter", className)}>
      <span id={labelId}>{label}</span>
      <Select value={value} onValueChange={onValueChange} disabled={disabled}>
        <SelectTrigger aria-labelledby={labelId} className={cn("list-select-trigger", triggerClassName)}>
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
  const labelId = React.useId()
  const start = total === 0 ? 0 : pageIndex * pageSize + 1
  const end = Math.min(total, pageIndex * pageSize + itemCount)
  const visiblePage = total === 0 ? 0 : pageIndex + 1
  const visiblePageCount = total === 0 ? 0 : pageCount

  return (
    <div data-slot="list-pagination" className={cn("list-pagination", className)}>
      <span>{loading ? "加载中..." : <>显示 <strong>{start}-{end}</strong></>}</span>
      <span>共 <strong>{total}</strong> 条</span>
      <ListSelectFilter
        id={labelId}
        label="每页"
        value={String(pageSize)}
        onValueChange={(value) => onPageSizeChange(Number(value))}
        options={pageSizeOptions.map((option) => [String(option), `${option} 条`] as const)}
        disabled={loading}
        className="list-page-size"
        triggerClassName="list-page-size-trigger"
      />
      <span><strong>{visiblePage}</strong> / <strong>{visiblePageCount}</strong> 页</span>
      <div className="list-pagination-actions">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" type="button" aria-label="上一页" onClick={() => onPageChange(pageIndex - 1)} disabled={loading || pageIndex <= 0 || total === 0}>
              <ChevronLeft />
            </Button>
          </TooltipTrigger>
          <TooltipContent>上一页</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" type="button" aria-label="下一页" onClick={() => onPageChange(pageIndex + 1)} disabled={loading || pageIndex >= pageCount - 1 || total === 0}>
              <ChevronRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>下一页</TooltipContent>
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
