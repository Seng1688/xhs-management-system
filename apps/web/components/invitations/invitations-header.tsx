import { CalendarDays, List, Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

type InvitationsHeaderProps = {
  countLabel: string
  onCreateNew: () => void
  onViewChange: (view: "list" | "calendar") => void
  view: "list" | "calendar"
}

function InvitationsHeader({
  countLabel,
  onCreateNew,
  onViewChange,
  view,
}: InvitationsHeaderProps) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary">Creator CRM</p>
        <div className="space-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-normal">
            Invitations
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Track collaboration invites, store visits, product exchanges, and
            next actions in one place.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div
          aria-label="Invitation view"
          className="flex items-center rounded-4xl border border-border bg-muted/50 p-1"
          role="group"
        >
          <Button
            aria-pressed={view === "list"}
            size="sm"
            type="button"
            variant={view === "list" ? "default" : "ghost"}
            onClick={() => onViewChange("list")}
          >
            <List aria-hidden="true" />
            List
          </Button>
          <Button
            aria-pressed={view === "calendar"}
            size="sm"
            type="button"
            variant={view === "calendar" ? "default" : "ghost"}
            onClick={() => onViewChange("calendar")}
          >
            <CalendarDays aria-hidden="true" />
            Calendar
          </Button>
        </div>
        <span className="rounded-md border border-border bg-background px-3 py-2 text-sm text-muted-foreground">
          {countLabel}
        </span>
        <Button onClick={onCreateNew} type="button">
          <Plus aria-hidden="true" />
          New
        </Button>
      </div>
    </header>
  )
}

export { InvitationsHeader }
