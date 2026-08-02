import * as React from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import type { SortState } from "./types"
import styles from "./list-system.module.css"

interface SortableHeaderProps extends Omit<React.ComponentPropsWithoutRef<"button">, "children" | "onChange"> {
  field: string
  label: React.ReactNode
  sort?: SortState
  onSortChange?: (sort: SortState) => void
}

function getNextSort(field: string, sort?: SortState): SortState {
  if (sort?.field !== field) return { field, direction: "asc" }
  return { field, direction: sort.direction === "asc" ? "desc" : "asc" }
}

function SortableHeader({ field, label, sort, onSortChange, className, disabled, ...props }: SortableHeaderProps) {
  const { t } = useTranslation("common")
  const activeDirection = sort?.field === field ? sort.direction : undefined
  const nextSort = getNextSort(field, sort)

  return (
    <button
      type="button"
      data-slot="sortable-header"
      data-direction={activeDirection}
      className={cn(styles.sortableHeader, className)}
      aria-label={t("list.sortBy", { field: typeof label === "string" ? label : field, direction: t(`list.${nextSort.direction}`) })}
      disabled={disabled || !onSortChange}
      onClick={() => onSortChange?.(nextSort)}
      {...props}
    >
      <span className={styles.sortLabel}>{label}</span>
      <span className={styles.sortIndicator} aria-hidden="true">
        <span className={styles.sortUp} />
        <span className={styles.sortDown} />
      </span>
    </button>
  )
}

export { SortableHeader, getNextSort }
export type { SortableHeaderProps }
