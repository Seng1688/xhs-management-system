"use client"

import { RotateCcw, X } from "lucide-react"
import { useState } from "react"

import { ContentAiChat } from "@/components/content/content-ai-chat"
import { ContentAiOverview } from "@/components/content/content-ai-overview"
import {
  useEnsureContentMutation,
  useSaveContentForInvitationMutation,
  useSendContentAiMessageMutation,
  useStartContentAiSessionMutation,
} from "@/hooks/use-content"
import type { Content, ContentAiSession, ContentInput } from "@/lib/content"
import { Button } from "@workspace/ui/components/button"
import { Dialog } from "@workspace/ui/components/dialog"

type ContentAiEditorProps = {
  contentId?: string
  invitationId: string
  shopName: string
  onClose: () => void
  onSaved: (content: Content) => void
}

function ContentAiEditor({
  contentId,
  invitationId,
  shopName,
  onClose,
  onSaved,
}: ContentAiEditorProps) {
  const [session, setSession] = useState<ContentAiSession | null>(null)
  const [error, setError] = useState("")
  const ensureMutation = useEnsureContentMutation()
  const startMutation = useStartContentAiSessionMutation()
  const sendMutation = useSendContentAiMessageMutation()
  const saveMutation = useSaveContentForInvitationMutation()
  const isGenerating = ensureMutation.isPending || startMutation.isPending
  const busy = isGenerating || sendMutation.isPending || saveMutation.isPending

  async function run(task: () => Promise<void>, fallback: string) {
    if (busy) return false

    setError("")
    try {
      await task()
      return true
    } catch (error) {
      setError(error instanceof Error ? error.message : fallback)
      return false
    }
  }

  function generate(overview: string) {
    return run(async () => {
      const id =
        contentId ?? (await ensureMutation.mutateAsync(invitationId)).content.id
      setSession(await startMutation.mutateAsync({ contentId: id, overview }))
    }, "Unable to generate content.")
  }

  function refine(sessionId: string, message: string) {
    return run(async () => {
      setSession(await sendMutation.mutateAsync({ sessionId, message }))
    }, "Unable to refine content.")
  }

  function save(input: ContentInput) {
    return run(async () => {
      const { content } = await saveMutation.mutateAsync({
        input,
        invitationId,
      })
      onSaved(content)
    }, "Unable to save AI content.")
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[70] bg-foreground/40 backdrop-blur-sm" />
      <Dialog.Content
        className="fixed top-1/2 left-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border bg-background shadow-xl"
        onEscapeKeyDown={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (!busy) onClose()
        }}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            <Dialog.Title className="font-heading text-lg font-semibold">
              {session ? "AI session" : "AI generate content"}
            </Dialog.Title>
            <Dialog.Description className="truncate text-sm text-muted-foreground">
              {shopName}
            </Dialog.Description>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {session ? (
              <Button
                disabled={busy}
                type="button"
                variant="outline"
                onClick={() => {
                  setError("")
                  setSession(null)
                }}
              >
                <RotateCcw aria-hidden="true" />
                Fresh session
              </Button>
            ) : null}
            <Dialog.Close asChild>
              <Button
                aria-label="Close AI editor"
                disabled={busy}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <X aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
        </header>

        {error ? (
          <p
            className="border-b px-4 py-2 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        ) : null}

        {session ? (
          <ContentAiChat
            isSaving={saveMutation.isPending}
            isSending={sendMutation.isPending}
            session={session}
            onSave={(input) => void save(input)}
            onSend={(message) => refine(session.session.id, message)}
          />
        ) : (
          <ContentAiOverview
            isGenerating={isGenerating}
            onGenerate={(overview) => void generate(overview)}
          />
        )}
      </Dialog.Content>
    </Dialog.Portal>
  )
}

export { ContentAiEditor }
