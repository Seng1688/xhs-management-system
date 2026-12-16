"use client"

import { Clipboard, Save } from "lucide-react"
import { useState, type ReactNode } from "react"

import type { ContentInput } from "@/lib/content"
import { Button } from "@workspace/ui/components/button"
import { useToast } from "@workspace/ui/components/toast"

type ContentEditorFormProps = {
  actions?: ReactNode
  content: ContentInput | null
  isSaving: boolean
  saveError?: string
  onSave: (input: ContentInput) => void
}

function ContentEditorForm({
  actions,
  content,
  isSaving,
  saveError,
  onSave,
}: ContentEditorFormProps) {
  const { toast } = useToast()
  const [title, setTitle] = useState(content?.title ?? "")
  const [body, setBody] = useState(content?.body ?? "")
  const [tagsText, setTagsText] = useState(content?.tags.join(" ") ?? "")
  const tags = parseTags(tagsText)
  const postText = [title, body, tags.join(" ")].filter(Boolean).join("\n\n")

  async function copyPost() {
    try {
      await navigator.clipboard.writeText(postText)
      toast({ title: "Post copied", variant: "success" })
    } catch {
      toast({ title: "Couldn’t copy the post", variant: "destructive" })
    }
  }

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        if (!isSaving) onSave({ body, tags, title })
      }}
    >
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={copyPost}>
            <Clipboard aria-hidden="true" />
            Copy post
          </Button>
          {actions}
        </div>

        <label className="grid gap-2 text-sm font-medium">
          Title
          <input
            className={inputClassName}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium">
          Body
          <textarea
            className={textAreaClassName}
            rows={15}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>

        <label className="grid gap-2 text-sm font-medium">
          Tags
          <textarea
            className="min-h-20 w-full min-w-0 resize-y rounded-md border border-input bg-background px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:text-sm"
            placeholder="#tag1 #tag2 #tag3"
            value={tagsText}
            onChange={(event) => setTagsText(event.target.value)}
          />
        </label>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {saveError ? (
          <p className="mr-auto text-sm text-destructive" role="alert">
            {saveError}
          </p>
        ) : null}
        <Button disabled={isSaving} type="submit">
          <Save aria-hidden="true" />
          {isSaving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  )
}

function parseTags(value: string) {
  return value
    .split(/[\s,，]+/)
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
}

const inputClassName =
  "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:text-sm"

const textAreaClassName =
  "w-full min-w-0 resize-y rounded-md border border-input bg-background px-3 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:text-sm"

export { ContentEditorForm }
