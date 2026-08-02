import * as React from "react"

import { cn } from "@/lib/utils"
import styles from "./list-system.module.css"

interface SequenceColumnProps extends React.ComponentPropsWithoutRef<"span"> {
  rowIndex: number
}

function SequenceColumn({ rowIndex, className, ...props }: SequenceColumnProps) {
  return (
    <span data-slot="sequence-column" className={cn(styles.sequenceValue, className)} {...props}>
      {rowIndex + 1}
    </span>
  )
}

const SequenceCell = SequenceColumn

export { SequenceCell, SequenceColumn }
export type { SequenceColumnProps }
