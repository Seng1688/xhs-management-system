"use client"

import { Bot, SearchCheck, SquarePen } from "lucide-react"
import * as React from "react"

import { ContentEditorModal } from "@/components/content/content-editor-modal"
import { ContentInvitationList } from "@/components/content/content-invitation-list"
import {
  useContentInvitations,
  useEnsureContentMutation,
  useUpdateContentMutation,
} from "@/hooks/use-content"
import type {
  Content,
  ContentInput,
  ContentInvitationItem,
} from "@/lib/content"
import { Button } from "@workspace/ui/components/button"
import { useToast } from "@workspace/ui/components/toast"

const externalTools = [
  {
    href: "https://creator.xiaohongshu.com/login",
    icon: SquarePen,
    label: "创作者中心",
  },
  {
    href: "https://www.lingkechaci.com/",
    icon: SearchCheck,
    label: "零克查词",
  },
  {
    href: "https://gemini.google.com/app",
    icon: Bot,
    label: "Gemini",
  },
] as const

function ContentPage() {
  const { toast } = useToast()
  const invitationsQuery = useContentInvitations()
  const ensureContentMutation = useEnsureContentMutation()
  const updateContentMutation = useUpdateContentMutation()
  const [editingItem, setEditingItem] =
    React.useState<ContentInvitationItem | null>(null)
  const [editingContent, setEditingContent] = React.useState<Content | null>(
    null
  )

  const items = invitationsQuery.data?.items ?? []

  async function openEditor(item: ContentInvitationItem) {
    try {
      const response = await ensureContentMutation.mutateAsync(
        item.invitation.id
      )
      setEditingItem(item)
      setEditingContent(response.content)
    } catch (error) {
      toast({
        title: getErrorMessage(error, "Unable to open content editor."),
        variant: "destructive",
      })
    }
  }

  async function saveContent(input: ContentInput) {
    if (!editingContent) {
      return
    }

    try {
      await updateContentMutation.mutateAsync({
        contentId: editingContent.id,
        input,
      })
      closeEditor()
    } catch (error) {
      toast({
        title: getErrorMessage(error, "Unable to save content."),
        variant: "destructive",
      })
    }
  }

  function closeEditor() {
    setEditingItem(null)
    setEditingContent(null)
  }

  return (
    <main className="flex min-h-[calc(100vh-8rem)] flex-col gap-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-primary">Creator CRM</p>
          <div className="space-y-1">
            <h1 className="font-heading text-3xl font-semibold tracking-normal">
              Content
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Draft XHS posts for pending, scheduled, and completed invitations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap justify-start gap-2 md:justify-end">
          {externalTools.map((tool) => {
            const Icon = tool.icon

            return (
              <Button
                key={tool.href}
                asChild
                size="icon"
                type="button"
                variant="outline"
              >
                <a
                  aria-label={tool.label}
                  href={tool.href}
                  rel="noreferrer"
                  target="_blank"
                  title={tool.label}
                >
                  <Icon aria-hidden="true" />
                </a>
              </Button>
            )
          })}
        </div>
      </header>

      <ContentInvitationList
        isLoading={invitationsQuery.isLoading}
        items={items}
        onEdit={openEditor}
      />

      {editingItem && editingContent ? (
        <ContentEditorModal
          key={`${editingContent.id}-${editingContent.updatedAt}`}
          content={editingContent}
          invitation={editingItem.invitation}
          isSaving={updateContentMutation.isPending}
          onClose={closeEditor}
          onSave={(input) => void saveContent(input)}
        />
      ) : null}
    </main>
  )
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export { ContentPage }
