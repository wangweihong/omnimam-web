import * as React from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import styles from "./list-system.module.css"

interface ListEmptyStateProps extends Omit<React.ComponentPropsWithoutRef<"div">, "title"> {
  title?: React.ReactNode
}

function ListEmptyState({ title, className, children, ...props }: ListEmptyStateProps) {
  const { t } = useTranslation("common")
  return (
    <div data-slot="list-empty-state" className={cn(styles.stateRow, className)} role="row" {...props}>
      <div role="cell">
        <strong>{title ?? t("states.noData")}</strong>
        {children ? <p>{children}</p> : null}
      </div>
    </div>
  )
}

export { ListEmptyState }
export type { ListEmptyStateProps }
