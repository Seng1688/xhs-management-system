"use client"

import {
  Bot,
  Check,
  ChevronDown,
  Clipboard,
  Maximize2,
  RotateCcw,
  Send,
  Wrench,
  X,
} from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"
import Markdown from "react-markdown"

import {
  invitationFields,
  loadChat,
  refreshSession,
  streamAgent,
  type AgentApproval,
  type AgentEvent,
  type AgentToolActivity,
  type ChatState,
} from "@/lib/agent"
import { Button } from "@workspace/ui/components/button"
import { useToast } from "@workspace/ui/components/toast"
import { cn } from "@workspace/ui/lib/utils"

const emptyChat: ChatState = { messages: [], approvals: [] }
const messageLimit = 8000
const bubbleStyles =
  "max-w-[60%] min-w-0 rounded-xl px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere]"
type Work = "loading" | "chat" | "approve" | "decline" | "refresh"
type InvitationResult = Extract<
  AgentEvent,
  { type: "invitation-result" }
>["result"]

function AgentChat() {
  const { toast } = useToast()
  const [chat, setChat] = useState<ChatState>(emptyChat)
  const [draft, setDraft] = useState("")
  const [work, setWork] = useState<Work | null>("loading")
  const [error, setError] = useState("")
  const [result, setResult] = useState<InvitationResult | null>(null)
  const request = useRef<AbortController | null>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const expandedComposer = useRef<HTMLDialogElement>(null)

  async function copyMessage(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast({ title: "Message copied", variant: "success" })
    } catch {
      toast({ title: "Couldn’t copy the message", variant: "destructive" })
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    loadChat(controller.signal)
      .then(setChat)
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error ? error.message : "Unable to load the chat."
          )
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          request.current = null
          setWork(null)
        }
      })
    return () => request.current?.abort()
  }, [])

  useEffect(() => {
    const pane = transcript.current
    if (pane) pane.scrollTop = pane.scrollHeight
  }, [chat, result, work])

  async function run(
    action: Work,
    task: (signal: AbortSignal) => Promise<void>
  ) {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setError("")
    setWork(action)
    try {
      await task(controller.signal)
    } catch (error) {
      if (!controller.signal.aborted)
        setError(
          error instanceof Error
            ? error.message
            : "Unable to complete the chat action."
        )
    } finally {
      if (!controller.signal.aborted) {
        request.current = null
        setWork(null)
      }
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || work || error || chat.approvals.length) return
    await run("chat", async (signal) => {
      expandedComposer.current?.close()
      setDraft("")
      setResult(null)
      setChat((current) => ({
        ...current,
        messages: [
          ...current.messages,
          { id: crypto.randomUUID(), role: "user", text: message },
        ],
      }))
      await streamAgent("chat", { message }, signal, streamEvents())
    })
  }

  async function decide(
    approval: AgentApproval,
    decision: "approve" | "decline"
  ) {
    if (work || error) return
    await run(decision, async (signal) => {
      setResult(null)
      const onEvent = streamEvents()
      await streamAgent(
        "approval",
        { runId: approval.runId, toolCallId: approval.toolCallId, decision },
        signal,
        onEvent
      )
      setChat((current) => ({
        ...current,
        approvals: current.approvals.filter(
          (item) =>
            item.toolCallId !== approval.toolCallId ||
            item.runId !== approval.runId
        ),
      }))
    })
  }

  function streamEvents() {
    let replyId = crypto.randomUUID()
    return (event: AgentEvent) => {
      if (event.type === "text") {
        const id = replyId
        setChat((current) => {
          const last = current.messages.at(-1)
          return {
            ...current,
            messages:
              last?.role === "assistant" && last.id === id
                ? [
                    ...current.messages.slice(0, -1),
                    { ...last, text: last.text + event.text },
                  ]
                : [
                    ...current.messages,
                    { id, role: "assistant", text: event.text },
                  ],
          }
        })
      } else if (event.type === "tool") {
        replyId = crypto.randomUUID()
        setChat((current) => {
          const index = current.messages.findIndex(
            ({ id }) => id === event.activity.id
          )
          return {
            ...current,
            messages:
              index === -1
                ? [...current.messages, event.activity]
                : current.messages.map((entry, position) =>
                    position === index ? { ...entry, ...event.activity } : entry
                  ),
          }
        })
      } else if (event.type === "approval") {
        setChat((current) => ({
          ...current,
          approvals: [
            ...current.approvals.filter(
              (item) =>
                item.toolCallId !== event.approval.toolCallId ||
                item.runId !== event.approval.runId
            ),
            event.approval,
          ],
        }))
      } else if (event.type === "invitation-result") {
        setResult(event.result)
      }
    }
  }

  const busy = work !== null
  const assistantWorking =
    work === "chat" || work === "approve" || work === "decline"
  const waitingForApproval = chat.approvals.length > 0
  const composerDisabled = busy || waitingForApproval || !!error
  const canSend = !composerDisabled && !!draft.trim()
  const workingLabel = {
    loading: "Loading chat…",
    chat: "Assistant is responding…",
    approve: "Creating invitation…",
    decline: "Declining invitation…",
    refresh: "Starting a new session…",
  }

  return (
    <section
      aria-labelledby="agent-heading"
      className="mx-auto flex h-[calc(100dvh-6.5rem)] min-h-[30rem] max-w-4xl flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm lg:h-[calc(100dvh-3rem)]"
    >
      <header className="flex items-center justify-between gap-3 border-b px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Bot className="size-5" aria-hidden="true" />
          </div>
          <h1
            id="agent-heading"
            className="truncate font-heading text-lg font-semibold"
          >
            XHS Assistant
          </h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={busy}
          aria-label="Refresh session"
          onClick={() =>
            void run("refresh", async (signal) => {
              setChat(await refreshSession(signal))
              setDraft("")
              setResult(null)
            })
          }
        >
          <RotateCcw aria-hidden="true" />
          <span className="hidden sm:inline">Refresh session</span>
        </Button>
      </header>

      <div
        ref={transcript}
        role="region"
        aria-label="Chat transcript"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6"
      >
        {chat.messages.length === 0 &&
        !waitingForApproval &&
        work === null &&
        !error ? (
          <div className="grid min-h-full content-center justify-items-center gap-2 text-center">
            <Bot className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">Start a conversation</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Ask a question or describe the invitation you’d like to create.
            </p>
          </div>
        ) : null}
        <div className="space-y-4">
          {chat.messages.map((message) =>
            message.role === "tool" ? (
              <ToolActivity key={message.id} activity={message} />
            ) : (
              <article
                key={message.id}
                aria-label={message.role === "user" ? "You" : "XHS Assistant"}
                className={cn(
                  "flex items-start gap-2",
                  message.role === "user" && "justify-end"
                )}
              >
                {message.role === "user" ? (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="shrink-0 self-center text-muted-foreground"
                      aria-label="Copy message"
                      title="Copy message"
                      onClick={() => void copyMessage(message.text)}
                    >
                      <Clipboard aria-hidden="true" />
                    </Button>
                    <div
                      className={cn(
                        bubbleStyles,
                        "bg-primary whitespace-pre-wrap text-primary-foreground"
                      )}
                    >
                      {message.text}
                    </div>
                  </>
                ) : (
                  <>
                    <AssistantAvatar />
                    <div
                      className={cn(
                        bubbleStyles,
                        "space-y-2 bg-muted/60 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5"
                      )}
                    >
                      <Markdown disallowedElements={["img"]}>
                        {message.text}
                      </Markdown>
                    </div>
                  </>
                )}
              </article>
            )
          )}
          {chat.approvals.map((approval) => (
            <InvitationApproval
              key={`${approval.runId}:${approval.toolCallId}`}
              approval={approval}
              disabled={busy || !!error}
              decide={(decision) => void decide(approval, decision)}
            />
          ))}
          {result ? (
            <p
              role="status"
              className="rounded-lg border px-3 py-2 text-sm [overflow-wrap:anywhere]"
            >
              {result.outcome === "created"
                ? `Invitation created · ${result.invitationId}`
                : result.message}
            </p>
          ) : null}
          {assistantWorking && !(work === "chat" && waitingForApproval) ? (
            <div aria-hidden="true" className="flex items-start gap-2">
              <AssistantAvatar />
              <span
                className={cn(
                  bubbleStyles,
                  "bg-muted/60 font-mono font-bold tracking-widest motion-safe:animate-pulse"
                )}
              >
                ...
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <form onSubmit={submit} className="space-y-2 border-t px-4 py-3 sm:px-6">
        {error ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p role="alert" className="text-destructive">
              {error}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void run("loading", async (signal) =>
                  setChat(await loadChat(signal))
                )
              }
            >
              Reload chat
            </Button>
          </div>
        ) : null}
        <p
          role="status"
          className={cn(
            "text-xs text-muted-foreground",
            (assistantWorking || (!work && !waitingForApproval)) && "sr-only"
          )}
        >
          {work
            ? workingLabel[work]
            : waitingForApproval
              ? "Approve or decline the invitation to continue."
              : ""}
        </p>
        <div className="flex items-end gap-2">
          <textarea
            aria-label="Message"
            rows={2}
            maxLength={messageLimit}
            value={draft}
            placeholder="Message XHS Assistant…"
            disabled={composerDisabled}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }}
            className="min-h-14 w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Expand message editor"
            aria-haspopup="dialog"
            title="Expand message editor"
            disabled={composerDisabled}
            onClick={() => expandedComposer.current?.showModal()}
          >
            <Maximize2 aria-hidden="true" />
          </Button>
          <Button type="submit" disabled={!canSend}>
            <Send aria-hidden="true" /> Send
          </Button>
        </div>
      </form>

      <dialog
        ref={expandedComposer}
        aria-labelledby="expanded-message-heading"
        className="fixed inset-0 m-auto h-[min(40rem,calc(100dvh-2rem))] w-[calc(100%-2rem)] max-w-3xl rounded-xl border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-foreground/40"
      >
        <form
          onSubmit={submit}
          className="flex h-full flex-col gap-4 p-4 sm:p-6"
        >
          <h2
            id="expanded-message-heading"
            className="font-heading text-lg font-semibold"
          >
            Write a message
          </h2>
          <textarea
            aria-label="Message"
            maxLength={messageLimit}
            value={draft}
            placeholder="Message XHS Assistant…"
            disabled={composerDisabled}
            onChange={(event) => setDraft(event.target.value)}
            className="min-h-0 w-full flex-1 resize-none rounded-lg border bg-background px-3 py-2 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => expandedComposer.current?.close()}
            >
              Done
            </Button>
            <Button type="submit" disabled={!canSend}>
              <Send aria-hidden="true" /> Send
            </Button>
          </div>
        </form>
      </dialog>
    </section>
  )
}

function AssistantAvatar() {
  return (
    <span
      aria-hidden="true"
      className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
    >
      <Bot className="size-4" />
    </span>
  )
}

const toolLabels: Record<string, string> = {
  skill: "Load skill",
  searchShop: "Search for shop",
  getJoiners: "Look up joiners",
  prepareInvitation: "Prepare invitation",
  createInvitation: "Create invitation",
}

const toolStatuses = {
  running: "Running",
  completed: "Completed",
  failed: "Failed",
  "awaiting-approval": "Awaiting approval",
  declined: "Declined",
}

function ToolActivity({ activity }: { activity: AgentToolActivity }) {
  const hasDetails = activity.input || activity.output
  const label = (
    <>
      <Wrench className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {toolLabels[activity.name] ?? activity.name}
      </span>
      <span
        className={cn(
          "text-muted-foreground",
          activity.status === "failed" && "text-destructive"
        )}
      >
        {toolStatuses[activity.status]}
      </span>
    </>
  )
  const rowStyles = "flex items-center gap-x-2 gap-y-1 px-3 py-2 text-xs"

  return (
    <div className="ml-10 w-fit max-w-[60%] rounded-lg border bg-background">
      {hasDetails ? (
        <details className="group min-w-0">
          <summary
            className={cn(
              rowStyles,
              "cursor-pointer list-none [&::-webkit-details-marker]:hidden"
            )}
          >
            {label}
            <ChevronDown
              className="size-3.5 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="space-y-2 border-t px-3 py-2 text-xs">
            {[
              ["Input", activity.input],
              ["Result", activity.output],
            ].map(([name, value]) =>
              value ? (
                <div key={String(name)}>
                  <p className="font-medium">{String(name)}</p>
                  <pre className="mt-1 [overflow-wrap:anywhere] whitespace-pre-wrap">
                    {JSON.stringify(value, null, 2)}
                  </pre>
                </div>
              ) : null
            )}
          </div>
        </details>
      ) : (
        <div className={rowStyles}>{label}</div>
      )}
    </div>
  )
}

function InvitationApproval({
  approval,
  disabled,
  decide,
}: {
  approval: AgentApproval
  disabled: boolean
  decide: (decision: "approve" | "decline") => void
}) {
  const fields = Object.entries(invitationFields).flatMap<{
    label: string
    value: string
    list?: boolean
  }>(([field, label]) => {
    const value = approval.invitation[field as keyof typeof invitationFields]
    if (!value) return []
    const summary =
      field === "rawTextBackup" || field === "remarks" || field === "compensation"
    return [{ label, value, list: summary && /^ {0,3}- /m.test(value) }]
  })
  if (approval.joiners.length)
    fields.push({ label: "Joiners", value: approval.joiners.join(", ") })

  return (
    <section
      aria-label="Invitation approval"
      className="max-w-2xl space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4"
    >
      <h2 className="font-medium">Approve invitation</h2>
      <dl className="grid gap-x-5 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        {fields.map(({ label, value, list }) => (
          <div className="contents" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="[overflow-wrap:anywhere]">
              {list ? (
                <div className="space-y-1 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
                  <Markdown allowedElements={["p", "ul", "li"]} unwrapDisallowed>
                    {value}
                  </Markdown>
                </div>
              ) : (
                <div className="whitespace-pre-wrap">{value}</div>
              )}
            </dd>
          </div>
        ))}
        {approval.invitation.shopSourceUrl ? (
          <div className="contents">
            <dt className="text-muted-foreground">Source</dt>
            <dd>
              <a
                href={approval.invitation.shopSourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline"
              >
                View shop source
              </a>
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          disabled={disabled}
          onClick={() => decide("approve")}
        >
          <Check aria-hidden="true" /> Approve
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => decide("decline")}
        >
          <X aria-hidden="true" /> Decline
        </Button>
      </div>
    </section>
  )
}

export { AgentChat }
