import * as React from "react"

import { cn } from "@/lib/utils"
import styles from "./error-state.module.css"

type ErrorStateProps = React.ComponentPropsWithoutRef<"div"> & {
  icon: React.ReactNode
  title: React.ReactNode
  message: React.ReactNode
  detail?: React.ReactNode
}

function ErrorState({
  className,
  icon,
  title,
  message,
  detail,
  ...props
}: ErrorStateProps) {
  return (
    <div data-slot="error-state" className={cn(styles.root, className)} {...props}>
      {icon}
      <div>
        <strong>{title}</strong>
        <p className={styles.message}>{message}</p>
        {detail ? <small className={styles.detail}>{detail}</small> : null}
      </div>
    </div>
  )
}

export { ErrorState }
export type { ErrorStateProps }
