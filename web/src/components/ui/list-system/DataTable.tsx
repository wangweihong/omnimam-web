import * as React from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { Checkbox } from "../checkbox"
import { ListEmptyState } from "./ListEmptyState"
import { ListSkeleton } from "./ListSkeleton"
import { RowActions } from "./RowActions"
import { SequenceColumn } from "./SequenceColumn"
import { SortableHeader } from "./SortableHeader"
import type { DataTableColumn, DataTableSelection, ListRowId, RowAction, SortState } from "./types"
import styles from "./list-system.module.css"

interface DataTableProps<T> extends Omit<React.ComponentPropsWithoutRef<"div">, "aria-label" | "children"> {
  "aria-label": string
  rows: readonly T[]
  columns: readonly DataTableColumn<T>[]
  getRowId: (row: T) => ListRowId
  getRowLabel?: (row: T, rowIndex: number) => string
  selection?: DataTableSelection<T>
  sort?: SortState
  onSortChange?: (sort: SortState) => void
  rowActions?: readonly RowAction<T>[] | ((row: T) => readonly RowAction<T>[])
  rowActionVisibleCount?: number
  onRowClick?: (row: T) => void
  busy?: boolean
  loading?: boolean
  emptyState?: React.ReactNode
  errorState?: React.ReactNode
  minWidth?: number | string
}

function DataTable<T>({
  "aria-label": ariaLabel,
  rows,
  columns,
  getRowId,
  getRowLabel,
  selection,
  sort,
  onSortChange,
  rowActions,
  rowActionVisibleCount,
  onRowClick,
  busy,
  loading = false,
  emptyState,
  errorState,
  minWidth,
  className,
  style,
  ...props
}: DataTableProps<T>) {
  const { t } = useTranslation("common")
  const selectableRows = selection ? rows.filter((row) => !selection.isRowDisabled?.(row)) : []
  const selectedOnPage = selection ? selectableRows.filter((row) => selection.selectedRowIds.has(getRowId(row))) : []
  const allOnPageSelected = selection ? selectableRows.length > 0 && selectedOnPage.length === selectableRows.length : false
  const someOnPageSelected = selection ? selectedOnPage.length > 0 && !allOnPageSelected : false
  const hasRowActions = Boolean(rowActions)
  const gridTemplateColumns = [
    selection ? "38px" : null,
    "66px",
    ...columns.map((column) => column.width ?? "minmax(140px, 1fr)"),
    hasRowActions ? "150px" : null,
  ].filter(Boolean).join(" ")

  function resolveRowActions(row: T) {
    if (!rowActions) return []
    return typeof rowActions === "function" ? rowActions(row) : rowActions
  }

  return (
    <div data-slot="data-table-viewport" className={cn(styles.tableViewport, className)} {...props}>
      <div
        data-slot="data-table"
        className={styles.table}
        style={{ ...style, minWidth, ["--list-table-columns" as string]: gridTemplateColumns }}
        role="table"
        aria-label={ariaLabel}
        aria-busy={busy ?? loading}
      >
        <div className={cn(styles.tableRow, styles.tableHeader)} role="row">
          {selection ? (
            <div className={cn(styles.tableCell, styles.checkCell)} role="columnheader">
              <Checkbox
                checked={allOnPageSelected ? true : someOnPageSelected ? "indeterminate" : false}
                aria-label={t("list.selectPage")}
                disabled={selectableRows.length === 0}
                onCheckedChange={() => selection.onPageSelectionChange(selectableRows, !allOnPageSelected)}
              />
            </div>
          ) : null}
          <div className={cn(styles.tableCell, styles.sequenceHeader)} role="columnheader">{t("list.sequence")}</div>
          {columns.map((column) => (
            <div
              key={column.id}
              className={cn(styles.tableCell, column.align && styles[column.align], column.className)}
              role="columnheader"
              aria-sort={column.sortable && sort?.field === column.id ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
            >
              {column.sortable ? (
                <SortableHeader field={column.id} label={column.header} sort={sort} onSortChange={onSortChange} />
              ) : column.header}
            </div>
          ))}
          {hasRowActions ? <div className={cn(styles.tableCell, styles.end)} role="columnheader">{t("list.actions")}</div> : null}
        </div>

        {loading ? <ListSkeleton columns={columns.length + 1 + (selection ? 1 : 0) + (hasRowActions ? 1 : 0)} rows={5} /> : null}
        {!loading && errorState ? errorState : null}
        {!loading && !errorState && rows.length === 0 ? emptyState ?? <ListEmptyState /> : null}
        {!loading && !errorState ? rows.map((row, rowIndex) => {
          const rowId = getRowId(row)
          const disabled = selection?.isRowDisabled?.(row) ?? false
          const selected = selection?.selectedRowIds.has(rowId) ?? false
          const label = selection?.getRowLabel?.(row, rowIndex) ?? getRowLabel?.(row, rowIndex) ?? String(rowId)
          const actions = resolveRowActions(row)

          return (
            <div
              key={rowId}
              className={styles.tableRow}
              role="row"
              data-selected={selected || undefined}
              data-disabled={disabled || undefined}
              data-interactive={onRowClick ? true : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              aria-label={onRowClick ? label : undefined}
              onClick={() => onRowClick?.(row)}
              onKeyDown={(event) => {
                if (!onRowClick || (event.key !== "Enter" && event.key !== " ")) return
                event.preventDefault()
                onRowClick(row)
              }}
            >
              {selection ? (
                <div className={cn(styles.tableCell, styles.checkCell)} role="cell" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                  <Checkbox
                    checked={selected}
                    disabled={disabled}
                    aria-label={t("list.selectRow", { name: label })}
                    onCheckedChange={(checked) => selection.onRowSelectionChange(row, checked === true)}
                  />
                </div>
              ) : null}
              <div className={cn(styles.tableCell, styles.sequenceCell)} role="cell"><SequenceColumn rowIndex={rowIndex} /></div>
              {columns.map((column) => (
                <div key={column.id} className={cn(styles.tableCell, column.align && styles[column.align], column.className)} role="cell">
                  {column.render(row, rowIndex)}
                </div>
              ))}
              {hasRowActions ? <div className={cn(styles.tableCell, styles.end)} role="cell" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}><RowActions row={row} actions={actions} visibleCount={rowActionVisibleCount} /></div> : null}
            </div>
          )
        }) : null}
      </div>
    </div>
  )
}

export { DataTable }
export type { DataTableProps }
