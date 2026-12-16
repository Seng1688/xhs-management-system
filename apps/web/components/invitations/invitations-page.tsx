"use client"

import * as React from "react"

import { CalendarMonthView } from "@/components/calendar/calendar-month-view"
import { CalendarToolbar } from "@/components/calendar/calendar-toolbar"
import { ConfirmDialog } from "@/components/common/confirm-dialog"
import { InvitationFilters } from "@/components/invitations/invitation-filters"
import { InvitationFormModal } from "@/components/invitations/invitation-form-modal"
import { InvitationsHeader } from "@/components/invitations/invitations-header"
import { InvitationsTable } from "@/components/invitations/invitations-table"
import {
  useDeleteInvitationMutation,
  useInvitations,
} from "@/hooks/use-invitations"
import type {
  Invitation,
  InvitationFilters as InvitationFilterValues,
} from "@/lib/invitations"
import { useRouter } from "next/navigation"

const defaultFilters: InvitationFilterValues = {
  search: "",
  status: "all",
  visitType: "all",
}

type FormMode = "closed" | "create" | "edit"
type InvitationView = "list" | "calendar"

type InvitationsPageProps = {
  initialView?: InvitationView
}

function InvitationsPage({ initialView = "list" }: InvitationsPageProps) {
  const router = useRouter()
  const [view, setView] = React.useState<InvitationView>(initialView)
  const [filters, setFilters] =
    React.useState<InvitationFilterValues>(defaultFilters)
  const [currentMonth, setCurrentMonth] = React.useState(() =>
    startOfMonth(new Date())
  )
  const [editingInvitation, setEditingInvitation] =
    React.useState<Invitation | null>(null)
  const [formMode, setFormMode] = React.useState<FormMode>("closed")
  const [creatingVisitDatetime, setCreatingVisitDatetime] = React.useState<
    string | null
  >(null)
  const [deletingInvitation, setDeletingInvitation] =
    React.useState<Invitation | null>(null)

  const deleteMutation = useDeleteInvitationMutation()
  const invitationsQuery = useInvitations(
    view === "list" ? filters : defaultFilters
  )
  const invitations = invitationsQuery.data?.invitations ?? []
  const scheduledInvitations = invitations.filter(
    (invitation) => invitation.visitDatetime
  )

  React.useEffect(() => {
    setView(initialView)
  }, [initialView])

  function changeView(nextView: InvitationView) {
    setView(nextView)
    router.replace(
      nextView === "calendar" ? "/invitations?view=calendar" : "/invitations",
      { scroll: false }
    )
  }

  function openCreateForm() {
    setEditingInvitation(null)
    setCreatingVisitDatetime(null)
    setFormMode("create")
  }

  function openEditForm(invitation: Invitation) {
    setEditingInvitation(invitation)
    setCreatingVisitDatetime(null)
    setFormMode("edit")
  }

  function closeForm() {
    setEditingInvitation(null)
    setCreatingVisitDatetime(null)
    setFormMode("closed")
  }

  function goToPreviousMonth() {
    setCurrentMonth((month) => addMonths(month, -1))
  }

  function goToNextMonth() {
    setCurrentMonth((month) => addMonths(month, 1))
  }

  function goToToday() {
    setCurrentMonth(startOfMonth(new Date()))
  }

  function openCalendarCreateForm(date: Date) {
    setEditingInvitation(null)
    setCreatingVisitDatetime(toDatetimeLocalValue(date))
    setFormMode("create")
  }

  function confirmDeleteInvitation() {
    if (!deletingInvitation) {
      return
    }

    deleteMutation.mutate(deletingInvitation.id, {
      onSuccess: () => setDeletingInvitation(null),
    })
  }

  return (
    <main className="flex flex-col gap-6">
      <InvitationsHeader
        countLabel={
          view === "list"
            ? `${invitations.length} visible`
            : `${scheduledInvitations.length} scheduled`
        }
        onCreateNew={openCreateForm}
        onViewChange={changeView}
        view={view}
      />

      {view === "list" ? (
        <section className="min-w-0 space-y-4">
          <InvitationFilters filters={filters} onFiltersChange={setFilters} />
          <InvitationsTable
            invitations={invitations}
            isLoading={invitationsQuery.isLoading}
            onEdit={openEditForm}
          />
        </section>
      ) : (
        <section className="space-y-4">
          <CalendarToolbar
            currentMonth={currentMonth}
            onNextMonth={goToNextMonth}
            onPreviousMonth={goToPreviousMonth}
            onToday={goToToday}
          />
          <CalendarMonthView
            currentMonth={currentMonth}
            invitations={scheduledInvitations}
            isLoading={invitationsQuery.isLoading}
            onCreateInvitation={openCalendarCreateForm}
            onDeleteInvitation={setDeletingInvitation}
            onEditInvitation={openEditForm}
          />
        </section>
      )}

      <ConfirmDialog
        description={
          deletingInvitation
            ? `Delete ${deletingInvitation.shopName}? This cannot be undone.`
            : ""
        }
        isConfirming={deleteMutation.isPending}
        isOpen={deletingInvitation !== null}
        title="Delete invitation"
        onCancel={() => setDeletingInvitation(null)}
        onConfirm={confirmDeleteInvitation}
      />

      <InvitationFormModal
        initialVisitDatetime={creatingVisitDatetime ?? undefined}
        invitation={formMode === "edit" ? editingInvitation : null}
        isOpen={formMode !== "closed"}
        onCancel={closeForm}
        onSaved={formMode === "edit" ? setEditingInvitation : closeForm}
      />
    </main>
  )
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

function toDatetimeLocalValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}T12:00`
}

export { InvitationsPage }
