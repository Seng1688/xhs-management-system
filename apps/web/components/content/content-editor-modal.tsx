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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[calc(100vh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-border bg-background shadow-xl">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 py-3">
          <div>
            <h2 className="font-heading text-lg font-semibold">Edit content</h2>
            <p className="text-sm text-muted-foreground">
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
