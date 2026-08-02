import * as React from "react"

import { cn } from "@/lib/utils"
import styles from "./list-system.module.css"

interface ListPageProps extends React.ComponentPropsWithoutRef<"section"> {
  toolbar: React.ReactNode
  batchActionBar?: React.ReactNode
  pagination: React.ReactNode
}

function ListPage({
  toolbar,
  batchActionBar,
  pagination,
  children,
  className,
  ...props
}: ListPageProps) {
  return (
    <section data-slot="list-page" className={cn(styles.listPage, className)} {...props}>
      {toolbar}
      {batchActionBar}
      {children}
      {pagination}
    </section>
  )
}

export { ListPage }
export type { ListPageProps }
