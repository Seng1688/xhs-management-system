"use client"

import { ContentInvitationCard } from "@/components/content/content-invitation-card"
import type { ContentInvitationItem } from "@/lib/content"
import { Pagination } from "@workspace/ui/components/pagination"
import * as React from "react"

type ContentInvitationListProps = {
  isLoading: boolean
  items: ContentInvitationItem[]
  onAiGenerate: (item: ContentInvitationItem) => void
  onEdit: (item: ContentInvitationItem) => void
}

function ContentInvitationList({
  isLoading,
  items,
  onAiGenerate,
  onEdit,
}: ContentInvitationListProps) {
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)

  React.useEffect(() => {
    setPage(1)
  }, [items])

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-background p-8 text-center text-sm text-muted-foreground">
        Loading content invitations...
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-background p-8 text-center text-sm text-muted-foreground">
        No invitations are ready for content yet.
      </div>
    )
  }

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleItems = items.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  return (
    <div className="space-y-3">
      <div className="grid gap-3">
        {visibleItems.map((item) => (
          <ContentInvitationCard
            key={item.invitation.id}
            item={item}
            onAiGenerate={onAiGenerate}
            onEdit={onEdit}
          />
        ))}
      </div>
      <Pagination
        itemLabel="content invitations"
        page={currentPage}
        pageSize={pageSize}
        total={items.length}
        onPageChange={setPage}
        onPageSizeChange={(nextPageSize) => {
          setPageSize(nextPageSize)
          setPage(1)
        }}
      />
    </div>
  )
}

export { ContentInvitationList }
