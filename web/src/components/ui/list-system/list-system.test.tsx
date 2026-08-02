import * as React from "react"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { setLanguagePreference } from "@/i18n"
import { TooltipProvider } from "../tooltip"
import { BatchActionBar } from "./BatchActionBar"
import { DataTable } from "./DataTable"
import { ListEmptyState } from "./ListEmptyState"
import { ListPagination } from "./ListPagination"
import { ListSearch } from "./ListSearch"
import { ResultSummary } from "./ResultSummary"
import { getNextSort } from "./SortableHeader"
import type { DataTableColumn, SortState } from "./types"

interface Row {
  id: string
  name: string
  status: string
}

const rows: Row[] = [
  { id: "a", name: "Alpha", status: "Ready" },
  { id: "b", name: "Beta", status: "Running" },
]

const columns: DataTableColumn<Row>[] = [
  { id: "name", header: "Name", sortable: true, render: (row) => row.name },
  { id: "status", header: "Status", render: (row) => row.status },
]

beforeEach(async () => {
  await setLanguagePreference("en-US")
})

afterEach(async () => {
  cleanup()
  await setLanguagePreference("en-US")
})

describe("List System", () => {
  it("reserves space for the search icon", () => {
    render(<ListSearch placeholder="Explore atomic tasks" />)
    expect(screen.getByPlaceholderText("Explore atomic tasks")).toHaveClass("pl-8")
  })

  it("keeps checkbox before page-local sequence and renders stable rows", () => {
    const selectedRowIds = new Set<string>()
    const { container } = render(
      <TooltipProvider>
        <DataTable
          aria-label="Applications"
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          getRowLabel={(row) => row.name}
          selection={{
            selectedRowIds,
            onRowSelectionChange: vi.fn(),
            onPageSelectionChange: vi.fn(),
          }}
        />
      </TooltipProvider>,
    )

    const table = container.querySelector('[data-slot="data-table"]')
    expect(table).toBeInTheDocument()
    const header = screen.getAllByRole("row")[0]
    expect(within(header).getByRole("checkbox", { name: "Select current page" })).toBeInTheDocument()
    expect(header.textContent).toContain("No.")
    expect(screen.getByText("Alpha")).toBeInTheDocument()
    expect(screen.getByText("Beta")).toBeInTheDocument()
    expect(screen.getByText("1")).toBeInTheDocument()
    expect(screen.getByText("2")).toBeInTheDocument()
  })

  it("cycles another field to ascending and the active field to descending", () => {
    expect(getNextSort("name")).toEqual({ field: "name", direction: "asc" })
    expect(getNextSort("name", { field: "name", direction: "asc" })).toEqual({ field: "name", direction: "desc" })
    expect(getNextSort("name", { field: "status", direction: "desc" })).toEqual({ field: "name", direction: "asc" })

    function SortHarness() {
      const [sort, setSort] = React.useState<SortState | undefined>()
      return <DataTable aria-label="Applications" rows={rows} columns={columns} getRowId={(row) => row.id} sort={sort} onSortChange={setSort} />
    }

    render(<SortHarness />)
    fireEvent.click(screen.getByRole("button", { name: "Sort by Name ascending" }))
    fireEvent.click(screen.getByRole("button", { name: "Sort by Name descending" }))
    expect(screen.getByRole("button", { name: "Sort by Name ascending" }).closest('[role="columnheader"]')).toHaveAttribute("aria-sort", "descending")
  })

  it("shows the full batch bar only when selection exists", () => {
    const onSelectCurrentPage = vi.fn()
    const { rerender } = render(
      <BatchActionBar selectedCount={0} onSelectCurrentPage={onSelectCurrentPage} onClearSelection={vi.fn()} />,
    )
    expect(screen.queryByRole("button", { name: "Select current page" })).not.toBeInTheDocument()

    rerender(
      <BatchActionBar
        selectedCount={6}
        onSelectCurrentPage={onSelectCurrentPage}
        onSelectAllResults={vi.fn()}
        onClearSelection={vi.fn()}
        actions={[{ id: "publish", label: "Publish", onSelect: vi.fn() }]}
      />,
    )
    expect(screen.getByText("6 selected")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Select current page" }))
    expect(onSelectCurrentPage).toHaveBeenCalledOnce()
    expect(screen.getByRole("button", { name: "Publish" })).toBeInTheDocument()
  })

  it("keeps unavailable all-results selection visible but disabled", () => {
    render(
      <BatchActionBar
        selectedCount={1}
        showSelectAllResults
        selectAllResultsDisabled
        selectAllResultsDisabledReason="Unavailable"
        onSelectCurrentPage={vi.fn()}
        onClearSelection={vi.fn()}
      />,
    )

    expect(screen.getByRole("button", { name: "Select all filtered results" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Select all filtered results" })).toHaveAttribute("title", "Unavailable")
  })

  it("supports first, previous, jump, next, last and page-size controls", () => {
    const onPageChange = vi.fn()
    const onPageSizeChange = vi.fn()
    render(
      <TooltipProvider>
        <ListPagination
          pagination={{ page: 24, pageSize: 50, total: 2486 }}
          itemCount={50}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </TooltipProvider>,
    )

    expect(screen.getByText("Items 1,201-1,250 of 2,486")).toBeInTheDocument()
    expect(screen.getByRole("spinbutton", { name: "Page number" })).toHaveValue(25)
    expect(screen.getByRole("button", { name: "First page" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Last page" })).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Last page" }))
    expect(onPageChange).toHaveBeenCalledWith(49)
    fireEvent.change(screen.getByRole("spinbutton", { name: "Page number" }), { target: { value: "12" } })
    fireEvent.click(screen.getByRole("button", { name: "Jump" }))
    expect(onPageChange).toHaveBeenCalledWith(11)
    fireEvent.change(screen.getByRole("spinbutton", { name: "Page number" }), { target: { value: "" } })
    fireEvent.blur(screen.getByRole("spinbutton", { name: "Page number" }))
    expect(screen.getByRole("spinbutton", { name: "Page number" })).toHaveValue(25)
  })

  it("provides an explicit empty-state slot", () => {
    render(<DataTable aria-label="Applications" rows={[]} columns={columns} getRowId={(row) => row.id} emptyState={<ListEmptyState title="No applications" />} />)
    expect(screen.getByText("No applications")).toBeInTheDocument()
  })

  it("formats result summaries with the current page range", () => {
    render(<ResultSummary total={2486} page={24} pageSize={50} itemCount={50} />)
    expect(screen.getByText("Items 1,201-1,250 of 2,486")).toBeInTheDocument()
  })
})
