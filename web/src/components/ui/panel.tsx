import * as React from "react"

import { cn } from "@/lib/utils"
import styles from "./panel.module.css"

type PanelElement = "aside" | "div" | "section"

type PanelProps = React.ComponentPropsWithoutRef<"div"> & {
  as?: PanelElement
}

function Panel({
  as: Component = "div",
  className,
  ...props
}: PanelProps) {
  return (
    <Component
      data-slot="panel"
      className={cn(styles.root, className)}
      {...props}
    />
  )
}

export { Panel }
export type { PanelProps }
