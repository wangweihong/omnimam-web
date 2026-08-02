import * as React from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"
import styles from "./list-system.module.css"

interface ResultSummaryProps extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  total: number
  page: number
  pageSize: number
  itemCount: number
  trailing?: React.ReactNode
}

function ListResultRange({ total, page, pageSize, itemCount }: Pick<ResultSummaryProps, "total" | "page" | "pageSize" | "itemCount">) {
  const { t, i18n } = useTranslation("common")
  const start = total === 0 || itemCount === 0 ? 0 : Math.max(0, page) * pageSize + 1
  const end = start === 0 ? 0 : Math.min(total, start + itemCount - 1)
  const formatter = React.useMemo(() => new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language), [i18n.language, i18n.resolvedLanguage])

  return <>{t("list.range", { start: formatter.format(start), end: formatter.format(end), total: formatter.format(total) })}</>
}

function ResultSummary({ total, page, pageSize, itemCount, trailing, className, ...props }: ResultSummaryProps) {
  return (
    <div data-slot="list-result-summary" className={cn(styles.resultSummary, className)} {...props}>
      <strong><ListResultRange total={total} page={page} pageSize={pageSize} itemCount={itemCount} /></strong>
      {trailing ? <div className={styles.resultTrailing}>{trailing}</div> : null}
    </div>
  )
}

export { ListResultRange, ResultSummary }
export type { ResultSummaryProps }
