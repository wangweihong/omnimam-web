import * as React from "react"
import { MoreHorizontal } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { Button } from "../button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu"
import { IconButton } from "../icon-button"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"
import styles from "./list-system.module.css"

export interface BatchAction {
  id: string
  label: React.ReactNode
  onSelect: () => void
  disabled?: boolean
  variant?: "default" | "danger"
}

interface BatchActionBarProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  selectedCount: number
  actions?: readonly BatchAction[]
  onSelectCurrentPage?: () => void
  onSelectAllResults?: () => void
  showSelectAllResults?: boolean
  selectAllResultsDisabled?: boolean
  selectAllResultsDisabledReason?: string
  onClearSelection?: () => void
  allResultsSelectionLabel?: React.ReactNode
}

function BatchActionBar({
  selectedCount,
  actions = [],
  onSelectCurrentPage,
  onSelectAllResults,
  showSelectAllResults = false,
  selectAllResultsDisabled = false,
  selectAllResultsDisabledReason,
  onClearSelection,
  allResultsSelectionLabel,
  className,
  ...props
}: BatchActionBarProps) {
  const { t } = useTranslation("common")
  const visibleActions = actions.slice(0, 3)
  const overflowActions = actions.slice(3)

  if (selectedCount <= 0) return null

  return (
    <div data-slot="batch-action-bar" className={cn(styles.batchActionBar, className)} {...props}>
      <div className={styles.batchSummary}>
        <strong>{t("list.selected", { count: selectedCount })}</strong>
        <span className={styles.batchDivider} aria-hidden="true" />
        {onSelectCurrentPage ? <button type="button" className={styles.batchLink} onClick={onSelectCurrentPage}>{t("list.selectCurrentPage")}</button> : null}
        {showSelectAllResults || onSelectAllResults ? (
          <button
            type="button"
            className={styles.batchLink}
            disabled={selectAllResultsDisabled || !onSelectAllResults}
            title={selectAllResultsDisabledReason}
            onClick={onSelectAllResults}
          >
            {allResultsSelectionLabel ?? t("list.selectAllResults")}
          </button>
        ) : null}
        {onClearSelection ? <button type="button" className={styles.batchLink} onClick={onClearSelection}>{t("list.clearSelection")}</button> : null}
      </div>
      <div className={styles.batchActions}>
        {visibleActions.map((action) => (
          <Button
            key={action.id}
            type="button"
            variant={action.variant === "danger" ? "danger" : "ghost"}
            size="table"
            disabled={action.disabled}
            className={styles.batchButton}
            onClick={action.onSelect}
          >
            {action.label}
          </Button>
        ))}
        {overflowActions.length > 0 ? (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <IconButton size="table" label={t("list.moreBatchActions")} tooltip={false} className={styles.batchMoreButton}>
                    <MoreHorizontal />
                  </IconButton>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>{t("list.moreBatchActions")}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              {overflowActions.map((action) => (
                <DropdownMenuItem
                  key={action.id}
                  disabled={action.disabled}
                  variant={action.variant === "danger" ? "danger" : "default"}
                  onSelect={action.onSelect}
                >
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </div>
  )
}

export { BatchActionBar }
export type { BatchActionBarProps }
