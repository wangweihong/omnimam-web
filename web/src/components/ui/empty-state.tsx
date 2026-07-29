import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import styles from "./empty-state.module.css"

const emptyStateVariants = cva(undefined, {
  variants: {
    variant: {
      section: undefined,
      compact: styles.compact,
      row: styles.row,
    },
    inTable: {
      true: styles.tableRow,
      false: undefined,
    },
  },
  defaultVariants: {
    variant: "section",
  },
})

type EmptyStateProps = React.ComponentPropsWithoutRef<"div"> &
  VariantProps<typeof emptyStateVariants>

function EmptyState({
  className,
  variant,
  inTable,
  ...props
}: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      data-variant={variant ?? "section"}
      className={cn(emptyStateVariants({ variant, inTable }), className)}
      {...props}
    />
  )
}

export { EmptyState, emptyStateVariants }
export type { EmptyStateProps }
