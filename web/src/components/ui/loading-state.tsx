import * as React from "react"

import { cn } from "@/lib/utils"
import { EmptyState, type EmptyStateProps } from "./empty-state"
import styles from "./loading-state.module.css"

type LoadingStateProps = EmptyStateProps & {
  withIndicator?: boolean
}

function LoadingState({
  className,
  withIndicator = false,
  ...props
}: LoadingStateProps) {
  return (
    <EmptyState
      data-slot="loading-state"
      data-with-indicator={withIndicator || undefined}
      className={cn(withIndicator && styles.withIndicator, className)}
      {...props}
    />
  )
}

export { LoadingState }
export type { LoadingStateProps }
