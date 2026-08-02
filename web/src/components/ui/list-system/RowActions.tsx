import * as React from "react"
import { MoreHorizontal } from "lucide-react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import { Button } from "../button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu"
import { IconButton } from "../icon-button"
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip"
import type { RowAction } from "./types"
import styles from "./list-system.module.css"

interface RowActionsProps<T> extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  row: T
  actions: readonly RowAction<T>[]
  visibleCount?: number
}

function RowActions<T>({ row, actions, visibleCount = 2, className, ...props }: RowActionsProps<T>) {
  const { t } = useTranslation("common")
  const visibleActions = actions.slice(0, visibleCount)
  const overflowActions = actions.slice(visibleCount)

  if (actions.length === 0) return null

  return (
    <div data-slot="row-actions" className={cn(styles.rowActions, className)} {...props}>
      {visibleActions.map((action) => (
        <Button
          key={action.id}
          type="button"
          variant={action.variant === "danger" ? "danger" : "ghost"}
          size="table"
          disabled={action.disabled}
          className={styles.rowActionButton}
          onClick={(event) => {
            event.stopPropagation()
            action.onSelect(row)
          }}
        >
          {action.label}
        </Button>
      ))}
      {overflowActions.length > 0 ? (
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <IconButton
                  size="table"
                  label={t("list.moreActions")}
                  tooltip={false}
                  className={styles.rowActionMenuButton}
                  onClick={(event) => event.stopPropagation()}
                >
                  <MoreHorizontal />
                </IconButton>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>{t("list.moreActions")}</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
            {overflowActions.map((action) => (
              <DropdownMenuItem
                key={action.id}
                disabled={action.disabled}
                variant={action.variant === "danger" ? "danger" : "default"}
                onSelect={(event) => {
                  event.stopPropagation()
                  action.onSelect(row)
                }}
              >
                {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}

export { RowActions }
export type { RowActionsProps }
