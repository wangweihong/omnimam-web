import type { ReactNode } from "react"

export type ListRowId = string | number
export type SortDirection = "asc" | "desc"

export interface SortState {
  field: string
  direction: SortDirection
}

export interface PaginationState {
  page: number
  pageSize: 20 | 50 | 100
  total: number
}

export interface DataTableColumn<T> {
  id: string
  header: ReactNode
  render: (row: T, rowIndex: number) => ReactNode
  sortable?: boolean
  align?: "start" | "center" | "end"
  width?: string
  className?: string
}

export interface DataTableSelection<T> {
  selectedRowIds: ReadonlySet<ListRowId>
  onRowSelectionChange: (row: T, selected: boolean) => void
  onPageSelectionChange: (rows: readonly T[], selected: boolean) => void
  isRowDisabled?: (row: T) => boolean
  getRowLabel?: (row: T, rowIndex: number) => string
}

export interface RowAction<T> {
  id: string
  label: ReactNode
  onSelect: (row: T) => void
  disabled?: boolean
  variant?: "default" | "danger"
}
