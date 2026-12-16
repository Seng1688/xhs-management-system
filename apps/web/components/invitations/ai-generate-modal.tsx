"use client"

import { CheckCircle2, LoaderCircle, Sparkles, X } from "lucide-react"
import * as React from "react"

import { useEscapeKey } from "@/hooks/use-escape-key"
import { Button } from "@workspace/ui/components/button"

type AiGenerateModalProps = {
  error?: string
  isComplete?: boolean
  isGenerating: boolean
  onClose: () => void
  onGenerate: (input: { additionalPrompt?: string; rawText: string }) => void
  rawText: string
}

function AiGenerateModal({
  error,
  isComplete = false,
  isGenerating,
  onClose,
  onGenerate,
  rawText,
}: AiGenerateModalProps) {
  const [draftRawText, setDraftRawText] = React.useState(rawText)
  const [additionalPrompt, setAdditionalPrompt] = React.useState(
    "contact name: shop name by default \ncontact role: agent by default \njoiner: sam and 恩恩 by default \ncontact number : - by default\nvisit date/time: \nremarks: include signature food if provided"
  )
  useEscapeKey(onClose, !isGenerating)

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-foreground/40 p-2 backdrop-blur-sm sm:p-4">
      <div className="flex max-h-[calc(100dvh-1rem)] w-full max-w-xl min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-background shadow-xl sm:max-h-[calc(100dvh-2rem)]">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border px-4 py-3">
          <div>
            <h3 className="font-heading text-lg font-semibold">AI Generate</h3>
            <p className="text-sm text-muted-foreground">
              Paste the XHS invitation text. Regenerate with extra instructions
              if the draft needs refinement.
            </p>
          </div>
          <Button
            aria-label="Close AI generate"
            size="icon-sm"
            type="button"
            variant="ghost"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </Button>
        </div>

        {isGenerating ? (
          <p
            role="status"
            className="flex items-center gap-2 border-b px-4 py-3 text-sm text-muted-foreground"
          >
            <LoaderCircle
              aria-hidden="true"
              className="size-4 motion-safe:animate-spin"
            />
            Analyzing invitation…
          </p>
        ) : isComplete ? (
          <p
            role="status"
            className="flex items-center gap-2 border-b px-4 py-3 text-sm text-muted-foreground"
          >
            <CheckCircle2 aria-hidden="true" className="size-4" />
            Invitation form is ready.
          </p>
        ) : null}

        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4">
          <label className="grid gap-2 text-sm font-medium">
            XHS raw invitation text
            <textarea
              className="min-h-44 w-full min-w-0 resize-y rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:text-sm"
              value={draftRawText}
              onChange={(event) => setDraftRawText(event.target.value)}
            />
          </label>

          <label className="grid gap-2 text-sm font-medium">
            Additional prompt
            <textarea
              className="min-h-24 w-full min-w-0 resize-y rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:text-sm"
              placeholder="Optional: refine the draft or shorten the compensation summary…"
              value={additionalPrompt}
              onChange={(event) => setAdditionalPrompt(event.target.value)}
            />
          </label>

          {error ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-border p-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={
              isGenerating || isComplete || draftRawText.trim().length === 0
            }
            type="button"
            onClick={() =>
              onGenerate({ additionalPrompt, rawText: draftRawText })
            }
          >
            <Sparkles aria-hidden="true" />
            {isGenerating ? "Generating..." : "Generate"}
          </Button>
        </div>
      </div>
    </div>
  )
}

export { AiGenerateModal }
