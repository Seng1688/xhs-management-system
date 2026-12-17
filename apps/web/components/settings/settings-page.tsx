"use client"

import { Save } from "lucide-react"
import { useState } from "react"

import { InvitationEmailSettings } from "@/components/settings/invitation-email-settings"
import {
  useAssistantSettings,
  useUpdateAssistantSettingsMutation,
} from "@/hooks/use-content"
import {
  useJoiners,
  useSaveAgentDefaultJoinersMutation,
} from "@/hooks/use-joiners"
import type { AssistantSettings } from "@/lib/content"
import { Button } from "@workspace/ui/components/button"
import { Tabs } from "@workspace/ui/components/tabs"

const tabClassName =
  "-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:border-primary data-[state=active]:text-foreground"
const panelClassName =
  "space-y-4 rounded-lg border bg-background p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=inactive]:hidden sm:p-6"

function SettingsPage() {
  return (
    <main className="flex max-w-3xl flex-col gap-6">
      <h1 className="font-heading text-3xl font-semibold">Settings</h1>
      <Tabs.Root className="space-y-4" defaultValue="agent-invitations">
        <Tabs.List
          aria-label="Settings categories"
          className="flex flex-wrap gap-x-2 border-b"
        >
          <Tabs.Trigger className={tabClassName} value="agent-invitations">
            Agent invitations
          </Tabs.Trigger>
          <Tabs.Trigger className={tabClassName} value="content-assistant">
            Content assistant
          </Tabs.Trigger>
          <Tabs.Trigger className={tabClassName} value="invitation-emails">
            Invitation emails
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content
          className={panelClassName}
          forceMount
          value="agent-invitations"
        >
          <AgentInvitationSettings />
        </Tabs.Content>
        <Tabs.Content
          className={panelClassName}
          forceMount
          value="content-assistant"
        >
          <ContentAssistantSettings />
        </Tabs.Content>
        <Tabs.Content
          className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value="invitation-emails"
        >
          <InvitationEmailSettings />
        </Tabs.Content>
      </Tabs.Root>
    </main>
  )
}

function ContentAssistantSettings() {
  const settingsQuery = useAssistantSettings()

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Default rules for AI-generated XHS posts.
      </p>
      {settingsQuery.data ? (
        <ContentAssistantForm settings={settingsQuery.data.settings} />
      ) : settingsQuery.isError && !settingsQuery.isFetching ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {settingsQuery.error.message}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void settingsQuery.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          Loading settings…
        </p>
      )}
    </>
  )
}

function AgentInvitationSettings() {
  const joinersQuery = useJoiners()
  const saveMutation = useSaveAgentDefaultJoinersMutation()
  const [selection, setSelection] = useState<string[]>()
  const savedIds = joinersQuery.data?.defaultJoinerIds ?? []
  const selectedIds = selection ?? savedIds
  const changed =
    selectedIds.length !== savedIds.length ||
    selectedIds.some((id) => !savedIds.includes(id))

  return (
    <>
      <p className="text-sm text-muted-foreground">
        Choose who the agent adds when you leave joiners unspecified. Leave
        everyone unchecked to have the agent ask each time.
      </p>
      {joinersQuery.data ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (saveMutation.isPending || !changed) return

            saveMutation.mutate(selectedIds, {
              onSuccess: () => setSelection(undefined),
            })
          }}
        >
          <fieldset
            className="min-w-0 space-y-2"
            disabled={saveMutation.isPending}
          >
            <legend className="text-sm font-medium">Default joiners</legend>
            {joinersQuery.data.joiners.length === 0 ? (
              <p className="text-sm text-muted-foreground">No joiners yet.</p>
            ) : null}
            <div className="grid gap-2 sm:grid-cols-2">
              {joinersQuery.data.joiners.map(({ email, id, name }) => (
                <label
                  key={id}
                  className="flex min-w-0 items-start gap-3 rounded-md border px-3 py-2 text-sm has-[:checked]:border-primary/50 has-[:checked]:bg-primary/5"
                >
                  <input
                    checked={selectedIds.includes(id)}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                    type="checkbox"
                    onChange={(event) => {
                      const checked = event.target.checked
                      setSelection((current) => {
                        const ids = current ?? savedIds
                        return checked
                          ? [...ids, id]
                          : ids.filter((joinerId) => joinerId !== id)
                      })
                    }}
                  />
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-medium">{name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {email}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {saveMutation.error ? (
              <p role="alert" className="mr-auto text-sm text-destructive">
                {saveMutation.error.message}
              </p>
            ) : null}
            <Button disabled={saveMutation.isPending || !changed} type="submit">
              <Save aria-hidden="true" />
              {saveMutation.isPending ? "Saving..." : "Save default joiners"}
            </Button>
          </div>
        </form>
      ) : joinersQuery.isError && !joinersQuery.isFetching ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {joinersQuery.error.message}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void joinersQuery.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          Loading joiners…
        </p>
      )}
    </>
  )
}

function ContentAssistantForm({ settings }: { settings: AssistantSettings }) {
  const saveMutation = useUpdateAssistantSettingsMutation()
  const [language, setLanguage] = useState(settings.language)
  const [tone, setTone] = useState(settings.tone)
  const [minWords, setMinWords] = useState(settings.minWords)
  const [maxWords, setMaxWords] = useState(settings.maxWords)
  const [bannedWordsText, setBannedWordsText] = useState(
    settings.bannedWords.join("、")
  )
  const [outputPrompt, setOutputPrompt] = useState(settings.outputPrompt)

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (saveMutation.isPending) return

        saveMutation.mutate({
          bannedWords: bannedWordsText
            .split(/[,\n、，]+/)
            .map((word) => word.trim())
            .filter(Boolean),
          language,
          maxWords,
          minWords,
          outputPrompt,
          tone,
        })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium">
          Language
          <input
            className={inputClassName}
            required
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Tone
          <input
            className={inputClassName}
            required
            value={tone}
            onChange={(event) => setTone(event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Minimum words
          <input
            className={inputClassName}
            min={1}
            required
            type="number"
            value={minWords || ""}
            onChange={(event) => setMinWords(Number(event.target.value))}
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Maximum words
          <input
            className={inputClassName}
            min={minWords || 1}
            required
            type="number"
            value={maxWords || ""}
            onChange={(event) => setMaxWords(Number(event.target.value))}
          />
        </label>
      </div>

      <label className="grid gap-2 text-sm font-medium">
        Banned words
        <textarea
          className={textAreaClassName}
          rows={3}
          value={bannedWordsText}
          onChange={(event) => setBannedWordsText(event.target.value)}
        />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Output prompt
        <textarea
          className={textAreaClassName}
          rows={12}
          required
          value={outputPrompt}
          onChange={(event) => setOutputPrompt(event.target.value)}
        />
      </label>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {saveMutation.error ? (
          <p role="alert" className="mr-auto text-sm text-destructive">
            {saveMutation.error.message}
          </p>
        ) : null}
        <Button disabled={saveMutation.isPending} type="submit">
          <Save aria-hidden="true" />
          {saveMutation.isPending ? "Saving..." : "Save settings"}
        </Button>
      </div>
    </form>
  )
}

const fieldClassName =
  "w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
const inputClassName = `${fieldClassName} h-10`
const textAreaClassName = `${fieldClassName} resize-y py-2`

export { SettingsPage }
