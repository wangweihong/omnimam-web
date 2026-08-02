import * as React from "react"

import { cn } from "@/lib/utils"
import styles from "./list-system.module.css"

interface ListToolbarProps extends React.ComponentPropsWithoutRef<"div"> {
  search?: React.ReactNode
  filters?: React.ReactNode
  utilityActions?: React.ReactNode
  primaryActions?: React.ReactNode
}

function ListToolbar({
  search,
  filters,
  utilityActions,
  primaryActions,
  className,
  ...props
}: ListToolbarProps) {
  return (
    <div data-slot="list-system-toolbar" className={cn(styles.toolbar, className)} {...props}>
      <div className={styles.queryControls}>
        {search}
        {filters}
      </div>
      <div className={styles.actionControls}>
        {utilityActions}
        {primaryActions}
      </div>
    </div>
  )
}

export { ListToolbar }
export type { ListToolbarProps }
