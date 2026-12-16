"use client"

import { Bot, X } from "lucide-react"
import { useState } from "react"

import { ContentAiEditor } from "@/components/content/content-ai-editor"
import { ContentEditorForm } from "@/components/content/content-editor-form"
import { InvitationForm } from "@/components/invitations/invitation-form"
import {
  useInvitationContent,
  useSaveContentForInvitationMutation,
} from "@/hooks/use-content"
import { useEscapeKey } from "@/hooks/use-escape-key"
import type { Content } from "@/lib/content"
import type { Invitation } from "@/lib/invitations"
import { Button } from "@workspace/ui/components/button"
import { Dialog } from "@workspace/ui/components/dialog"
import { Tabs } from "@workspace/ui/components/tabs"

type InvitationFormModalProps = {
  initialVisitDatetime?: string
  invitation: Invitation | null
  isOpen: boolean
  onCancel: () => void
  onSaved: (invitation: Invitation) => void
}

function InvitationFormModal({
  initialVisitDatetime,
  invitation,
  isOpen,
  onCancel,
  onSaved,
}: InvitationFormModalProps) {
  useEscapeKey(onCancel, isOpen)

  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-foreground/40 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex h-dvh w-full max-w-2xl min-w-0 flex-col overflow-hidden bg-background sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-lg sm:border sm:border-border sm:shadow-xl">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-semibold">
              {invitation ? "Edit invitation" : "Add invitation"}
            </h2>
            <p className="truncate text-sm text-muted-foreground">
              {invitation?.shopName ??
                "Capture the key collaboration details before follow-up."}
            </p>
          </div>
          <Button
            aria-label="Close invitation form"
            size="icon-sm"
            type="button"
            variant="ghost"
            onClick={onCancel}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        {invitation ? (
          <InvitationEditTabs
            key={invitation.id}
            invitation={invitation}
            onSaved={onSaved}
          />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <InvitationForm
              key={initialVisitDatetime ?? "new-invitation"}
              initialVisitDatetime={initialVisitDatetime}
              invitation={null}
              onSaved={onSaved}
            />
          </div>
        )}
      </div>
    </div>
  )
}

function InvitationEditTabs({
  invitation,
  onSaved,
}: {
  invitation: Invitation
  onSaved: (invitation: Invitation) => void
}) {
  const [tab, setTab] = useState("invitation")
  const viewingContent = tab === "content"
  const triggerClassName =
    "-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:border-primary data-[state=active]:text-foreground"

  return (
    <Tabs.Root
      className="flex min-h-0 flex-1 flex-col"
      value={tab}
      onValueChange={setTab}
    >
      <Tabs.List
        aria-label="Edit invitation sections"
        className="flex shrink-0 gap-2 border-b border-border px-4"
      >
        <Tabs.Trigger className={triggerClassName} value="invitation">
          Invitation
        </Tabs.Trigger>
        <Tabs.Trigger className={triggerClassName} value="content">
          Content
        </Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content
        forceMount
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        hidden={viewingContent}
        value="invitation"
      >
        <InvitationForm invitation={invitation} onSaved={onSaved} />
      </Tabs.Content>
      <Tabs.Content
        forceMount
        className="min-h-0 flex-1 flex-col data-[state=active]:flex"
        hidden={!viewingContent}
        value="content"
      >
        <InvitationContentEditor
          active={viewingContent}
          invitation={invitation}
        />
      </Tabs.Content>
    </Tabs.Root>
  )
}

function InvitationContentEditor({
  active,
  invitation,
}: {
  active: boolean
  invitation: Invitation
}) {
  const [aiOpen, setAiOpen] = useState(false)
  const [aiDraft, setAiDraft] = useState<Content | null>(null)
  const invitationId = invitation.id
  const contentQuery = useInvitationContent(invitationId, active)
  const saveMutation = useSaveContentForInvitationMutation()

  if (!contentQuery.data || !contentQuery.isFetchedAfterMount) {
    if (contentQuery.isError && !contentQuery.isFetching) {
      return (
        <div className="flex flex-wrap items-center gap-3 p-4">
          <p className="text-sm text-destructive" role="alert">
            {contentQuery.error.message}
          </p>
          <Button
            size="sm"
            type="button"
            variant="outline"
            onClick={() => void contentQuery.refetch()}
          >
            Try again
          </Button>
        </div>
      )
    }

    return (
      <p className="p-4 text-sm text-muted-foreground" role="status">
        Loading content…
      </p>
    )
  }

  const content = aiDraft ?? contentQuery.data.content

  return (
    <Dialog.Root open={aiOpen} onOpenChange={setAiOpen}>
      <ContentEditorForm
        key={aiDraft?.updatedAt}
        actions={
          <Dialog.Trigger asChild>
            <Button
              disabled={saveMutation.isPending}
              type="button"
              variant="outline"
            >
              <Bot aria-hidden="true" />
              AI Generate
            </Button>
          </Dialog.Trigger>
        }
        content={content}
        isSaving={saveMutation.isPending}
        saveError={saveMutation.error?.message}
        onSave={(input) => saveMutation.mutate({ input, invitationId })}
      />
      {aiOpen ? (
        <ContentAiEditor
          contentId={content?.id}
          invitationId={invitationId}
          shopName={invitation.shopName}
          onClose={() => setAiOpen(false)}
          onSaved={(draft) => {
            setAiDraft(draft)
            saveMutation.reset()
            setAiOpen(false)
          }}
        />
      ) : null}
    </Dialog.Root>
  )
}

export { InvitationFormModal }
