import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

type PaginationProps = {
  itemLabel?: string
  page: number
  pageSize: number
  pageSizeOptions?: number[]
  total: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

function Pagination({
  itemLabel = "items",
  page,
  pageSize,
  pageSizeOptions = [10, 20, 50],
  total,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1
  const lastItem = Math.min(page * pageSize, total)

  return (
    <div className="h-32 sm:h-20">
      <nav
        aria-label="Pagination"
        className="fixed inset-x-0 bottom-0 z-30 flex flex-col gap-3 border-t border-border bg-background/95 px-4 py-3 text-sm shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between md:px-8 lg:left-(--app-content-left)"
      >
        <p className="text-muted-foreground">
          {firstItem}-{lastItem} of {total} {itemLabel}
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-muted-foreground">
            <span>Per page</span>
            <select
              aria-label="Items per page"
              className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-2">
            <Button
              aria-label="Previous page"
              disabled={page === 1}
              size="sm"
              type="button"
              variant="outline"
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft aria-hidden="true" />
              <span className="hidden sm:inline">Previous</span>
            </Button>
            <span
              aria-live="polite"
              className="min-w-20 text-center text-muted-foreground"
            >
              Page {page} of {pageCount}
            </span>
            <Button
              aria-label="Next page"
              disabled={page === pageCount}
              size="sm"
              type="button"
              variant="outline"
              onClick={() => onPageChange(page + 1)}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      </nav>
    </div>
  )
}

export { Pagination }
