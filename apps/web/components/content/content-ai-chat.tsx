"use client"

import { Save, Send } from "lucide-react"
import * as React from "react"

import type {
  ContentAiMessage,
  ContentAiSession,
  ContentInput,
} from "@/lib/content"
import { Button } from "@workspace/ui/components/button"

type ContentAiChatProps = {
  isSaving: boolean
  isSending: boolean
  session: ContentAiSession
  onSave: (input: ContentInput) => void
  onSend: (message: string) => Promise<boolean>
}

function ContentAiChat({
  isSaving,
  isSending,
  onSave,
  onSend,
  session,
}: ContentAiChatProps) {
  const [message, setMessage] = React.useState("")
  const busy = isSending || isSaving

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (busy || !message.trim()) {
      return
    }

    if (await onSend(message.trim())) setMessage("")
  }

  return (
    <>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {session.messages.map((item) => (
          <ContentAiBubble
            key={item.id}
            disabled={busy}
            isSaving={isSaving}
            message={item}
            onSave={onSave}
          />
        ))}
      </div>

      <form
        className="flex shrink-0 flex-col gap-3 border-t border-border p-4"
        onSubmit={handleSubmit}
      >
        <textarea
          aria-label="Refinement message"
          className="min-h-24 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          disabled={busy}
          placeholder="Ask AI to refine the draft..."
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
        <div className="flex justify-end">
          <Button disabled={busy || !message.trim()} type="submit">
            <Send aria-hidden="true" />
            {isSending ? "Sending..." : "Send"}
          </Button>
        </div>
      </form>
    </>
  )
}

function ContentAiBubble({
  disabled,
  isSaving,
  message,
  onSave,
}: {
  disabled: boolean
  isSaving: boolean
  message: ContentAiMessage
  onSave: (input: ContentInput) => void
}) {
  const isAssistant = message.role === "assistant"

  if (!isAssistant) {
    return (
      <div className="ml-auto max-w-[82%] rounded-lg bg-primary px-4 py-3 text-sm text-primary-foreground">
        <p className="whitespace-pre-wrap">{message.message}</p>
      </div>
    )
  }

  const canSave = Boolean(
    message.generatedTitle && message.generatedBody && message.generatedTags
  )
  const changes = getChangeGroups(message)

  return (
    <div className="mr-auto max-w-[92%] space-y-3 rounded-lg border border-border bg-muted/40 p-4 text-sm">
      {canSave ? (
        <div className="space-y-3">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase">
              Title
            </p>
            <p className="font-medium">{message.generatedTitle}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase">
              Content
            </p>
            <p className="whitespace-pre-wrap">{message.generatedBody}</p>
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase">
              Tags
            </p>
            <p className="break-words">{message.generatedTags?.join(" ")}</p>
          </div>
        </div>
      ) : (
        <p className="whitespace-pre-wrap">{message.message}</p>
      )}

      {changes.length ? (
        <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
          <p className="mb-2 text-xs font-medium text-primary uppercase">
            Changes
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {changes.map((change) => (
              <ChangeList
                key={change.label}
                label={change.label}
                items={change.items}
              />
            ))}
          </div>
        </div>
      ) : null}

      {canSave ? (
        <div className="flex justify-end">
          <Button
            disabled={disabled}
            type="button"
            onClick={() =>
              onSave({
                body: message.generatedBody ?? "",
                tags: message.generatedTags ?? [],
                title: message.generatedTitle ?? "",
              })
            }
          >
            <Save aria-hidden="true" />
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function ChangeList({ items, label }: { items: string[]; label: string }) {
  return (
    <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2 text-emerald-700">
      <p className="mb-1 font-medium">{label}</p>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item}>- {item}</li>
        ))}
      </ul>
    </div>
  )
}

function getChangeGroups(message: ContentAiMessage) {
  if (!message.changeSummary) {
    return []
  }

  return [
    { items: message.changeSummary.title, label: "Title" },
    { items: message.changeSummary.body, label: "Content" },
    { items: message.changeSummary.tags, label: "Tags" },
  ].filter((change) => change.items.length > 0)
}

export { ContentAiChat }
