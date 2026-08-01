import * as React from "react"
import { cva } from "class-variance-authority"

import { cn } from "@/lib/utils"

const searchInputVariants = cva(
  "h-[var(--search-input-height)] w-full min-w-0 rounded-[var(--search-input-radius)] border border-[var(--search-input-border)] bg-[var(--search-input-background)] py-0 pr-[var(--search-input-padding-right)] pl-[var(--search-input-padding-left)] font-sans text-[length:var(--search-input-font-size)] leading-[var(--search-input-line-height)] font-[var(--search-input-font-weight)] tracking-normal text-[var(--search-input-foreground)] shadow-[var(--shadow-search-input)] outline-none backdrop-blur-[var(--search-input-backdrop-blur)] transition-none placeholder:text-[var(--search-input-placeholder)] hover:border-[var(--search-input-border)] hover:bg-[var(--search-input-background)] hover:shadow-[var(--shadow-search-input)] active:border-[var(--search-input-focus-border)] active:shadow-[var(--shadow-search-input-focus)] focus:border-[var(--search-input-focus-border)] focus:shadow-[var(--shadow-search-input-focus)] focus-visible:border-[var(--search-input-focus-border)] focus-visible:shadow-[var(--shadow-search-input-focus)] focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[var(--search-input-background)] disabled:text-[var(--search-input-foreground)] max-[640.02px]:pr-[var(--search-input-padding-right-mobile)]",
)

type SearchInputProps = Omit<
  React.ComponentPropsWithoutRef<"input">,
  "aria-label" | "children" | "type"
> & {
  label: string
  rootClassName?: string
  shortcut?: React.ReactNode
}

const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput(
    {
      className,
      disabled,
      label,
      rootClassName,
      shortcut = "⌘ K",
      ...props
    },
    ref,
  ) {
    return (
      <div
        data-slot="search-input"
        data-disabled={disabled ? "true" : undefined}
        className={cn(
          "relative min-w-0 data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-[var(--search-input-disabled-opacity)]",
          rootClassName,
        )}
      >
        <span
          data-slot="search-input-icon"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[var(--search-input-icon-left)] -translate-y-1/2 font-sans text-[length:var(--search-input-icon-font-size)] leading-[var(--search-input-line-height)] font-[var(--search-input-font-weight)] text-[var(--search-input-muted-foreground)]"
        >
          ⌕
        </span>
        <input
          ref={ref}
          data-slot="search-input-control"
          type="search"
          aria-label={label}
          aria-keyshortcuts="Meta+K Control+K"
          disabled={disabled}
          className={cn(searchInputVariants({ className }))}
          {...props}
        />
        <span
          data-slot="search-input-shortcut"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[var(--search-input-shortcut-right)] -translate-y-1/2 rounded-[var(--search-input-shortcut-radius)] border border-[var(--search-input-border)] bg-[var(--search-input-shortcut-background)] px-[var(--search-input-shortcut-padding-inline)] py-[var(--search-input-shortcut-padding-block)] font-sans text-[length:var(--search-input-shortcut-font-size)] leading-[var(--search-input-line-height)] font-[var(--search-input-font-weight)] tracking-normal text-[var(--search-input-muted-foreground)] max-[640.02px]:hidden"
        >
          {shortcut}
        </span>
      </div>
    )
  },
)

export { SearchInput, searchInputVariants }
export type { SearchInputProps }
