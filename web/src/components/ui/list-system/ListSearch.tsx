import * as React from "react"
import { Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "../input"
import styles from "./list-system.module.css"

interface ListSearchProps extends Omit<React.ComponentProps<typeof Input>, "type"> {
  onSearch?: () => void
}

function ListSearch({ onSearch, className, ...props }: ListSearchProps) {
  return (
    <form
      data-slot="list-search"
      className={styles.listSearch}
      onSubmit={(event) => {
        event.preventDefault()
        onSearch?.()
      }}
    >
      <Search aria-hidden="true" />
      <Input type="search" variant="toolbar" className={cn("pl-8", styles.listSearchInput, className)} {...props} />
    </form>
  )
}

export { ListSearch }
export type { ListSearchProps }
