import * as React from "react"
import { AlertCircle } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { Button } from "../button"
import styles from "./list-system.module.css"

interface ListErrorStateProps extends Omit<React.ComponentPropsWithoutRef<"div">, "title"> {
  title?: React.ReactNode
  message?: React.ReactNode
  onRetry?: () => void
}

function ListErrorState({ title, message, onRetry, className, children, ...props }: ListErrorStateProps) {
  const { t } = useTranslation("common")
  return (
    <div data-slot="list-error-state" className={cn(styles.stateRow, styles.errorState, className)} role="row" {...props}>
      <div role="cell">
        <AlertCircle aria-hidden="true" />
        <div>
          <strong>{title ?? t("states.requestFailed")}</strong>
          {message || children ? <p>{message ?? children}</p> : null}
        </div>
        {onRetry ? <Button type="button" variant="ghost" size="table" onClick={onRetry}>{t("actions.reload")}</Button> : null}
      </div>
    </div>
  )
}

export { ListErrorState }
export type { ListErrorStateProps }
