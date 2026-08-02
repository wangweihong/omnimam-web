import * as React from "react"

import { cn } from "@/lib/utils"
import styles from "./list-system.module.css"

interface ListSkeletonProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  columns: number
  rows?: number
}

function ListSkeleton({ columns, rows = 5, className, ...props }: ListSkeletonProps) {
  return (
    <div data-slot="list-skeleton" className={cn(styles.skeletonBody, className)} {...props}>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <div key={rowIndex} className={cn(styles.tableRow, styles.skeletonRow)} role="row">
          {Array.from({ length: columns }, (_, columnIndex) => (
            <div key={columnIndex} className={styles.tableCell} role="cell">
              <span className={styles.skeletonLine} />
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export { ListSkeleton }
export type { ListSkeletonProps }
