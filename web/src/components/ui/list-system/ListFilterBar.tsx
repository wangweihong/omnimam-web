import * as React from "react"

import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../select"
import styles from "./list-system.module.css"

type ListFilterOption = readonly [value: string, label: React.ReactNode]

function ListFilterBar({ className, ...props }: React.ComponentPropsWithoutRef<"div">) {
  return <div data-slot="list-filter-bar" className={cn(styles.filterBar, className)} {...props} />
}

interface ListSelectFilterProps {
  id?: string
  label: React.ReactNode
  value: string
  options: readonly ListFilterOption[]
  disabled?: boolean
  onValueChange: (value: string) => void
}

function ListSelectFilter({ id, label, value, options, disabled, onValueChange }: ListSelectFilterProps) {
  const generatedId = React.useId()
  const labelId = `${id ?? generatedId}-label`

  return (
    <div data-slot="list-system-select-filter" className={styles.selectFilter}>
      <span id={labelId}>{label}</span>
      <Select value={value} disabled={disabled} onValueChange={onValueChange}>
        <SelectTrigger size="default" variant="toolbar" aria-labelledby={labelId} className={styles.filterTrigger}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([optionValue, optionLabel]) => <SelectItem key={optionValue} value={optionValue}>{optionLabel}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

export { ListFilterBar, ListSelectFilter }
export type { ListFilterOption, ListSelectFilterProps }
