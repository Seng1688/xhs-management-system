"use client"

import { X } from "lucide-react"

import { ContentEditorForm } from "@/components/content/content-editor-form"
import { useEscapeKey } from "@/hooks/use-escape-key"
import type {
  Content,
  ContentInput,
  ContentInvitationItem,
} from "@/lib/content"
import { Button } from "@workspace/ui/components/button"

type ContentEditorModalProps = {
  content: Content
  invitation: ContentInvitationItem["invitation"]
  isSaving: boolean
  onClose: () => void
  onSave: (input: ContentInput) => void
}

function ContentEditorModal({
  content,
  invitation,
  isSaving,
  onClose,
  onSave,
}: ContentEditorModalProps) {
  useEscapeKey(onClose)

  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-foreground/40 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex h-dvh w-full max-w-3xl min-w-0 flex-col overflow-hidden bg-background sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-lg sm:border sm:border-border sm:shadow-xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <div className="min-w-0">
            <h2 className="font-heading text-lg font-semibold">Edit content</h2>
            <p className="truncate text-sm text-muted-foreground">
              {invitation.shopName}
            </p>
          </div>
          <Button
            aria-label="Close content editor"
            size="icon-sm"
            type="button"
            variant="ghost"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        <ContentEditorForm
          content={content}
          isSaving={isSaving}
          onSave={onSave}
        />
      </div>
    </div>
  )
}

export { ContentEditorModal }
