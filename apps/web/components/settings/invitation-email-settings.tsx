"use client"

import {
  CalendarClock,
  Mail,
  MapPin,
  Save,
  Send,
  UsersRound,
} from "lucide-react"
import { useState } from "react"

import {
  useInvitationEmailJoiners,
  useInvitationEmailSettings,
  useSaveInvitationEmailSettings,
  useSaveJoinerEmailPreference,
  useSendInvitationTestEmail,
  type InvitationEmailSchedule,
} from "@/hooks/use-invitation-email"
import { Button } from "@workspace/ui/components/button"
import { Tabs } from "@workspace/ui/components/tabs"

const defaultTestRecipient = "yongseng1688@gmail.com"
const emailTabClassName =
  "flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
const emailPanelClassName =
  "min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=inactive]:hidden"

function InvitationEmailSettings() {
  const settings = useInvitationEmailSettings()
  const save = useSaveInvitationEmailSettings()

  if (settings.isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading email settings…
      </p>
    )
  }
  if (!settings.data) {
    return (
      <EmailSettingsError
        message={settings.error.message}
        retry={() => void settings.refetch()}
      />
    )
  }

  const { enabled, from, smtpConfigured, schedule, directionsOrigin } =
    settings.data
  const changingToggle =
    save.variables !== undefined && "enabled" in save.variables
  const changingSchedule =
    save.variables !== undefined && "daysBefore" in save.variables
  const changingDirections =
    save.variables !== undefined && "directionsOrigin" in save.variables

  return (
    <div className="space-y-4 sm:space-y-5">
      <section className="space-y-3 rounded-xl border bg-card p-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <span className="hidden size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary min-[400px]:grid">
            <Mail className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-base font-semibold">
              Invitation email sending
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {smtpConfigured
                ? "Send scheduled reminders to opted-in joiners."
                : "Configure SMTP on the API to turn on sending."}
            </p>
          </div>
          <EmailToggle
            label="Invitation email sending"
            checked={enabled}
            pending={save.isPending && changingToggle}
            disabled={save.isPending || (!smtpConfigured && !enabled)}
            onClick={() => save.mutate({ enabled: !enabled })}
          />
        </div>
        {save.error && changingToggle ? (
          <p role="alert" className="text-sm text-destructive">
            {save.error.message}
          </p>
        ) : null}
      </section>

      <Tabs.Root
        className="rounded-xl border bg-card p-4 sm:p-6"
        defaultValue="schedule"
      >
        <Tabs.List
          aria-label="Invitation email sections"
          className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:mb-6 sm:grid-cols-4"
        >
          <Tabs.Trigger className={emailTabClassName} value="schedule">
            <CalendarClock className="size-4 shrink-0" aria-hidden="true" />
            Schedule
          </Tabs.Trigger>
          <Tabs.Trigger className={emailTabClassName} value="joiners">
            <UsersRound className="size-4 shrink-0" aria-hidden="true" />
            Joiners
          </Tabs.Trigger>
          <Tabs.Trigger className={emailTabClassName} value="directions">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            Directions
          </Tabs.Trigger>
          <Tabs.Trigger className={emailTabClassName} value="test">
            <Send className="size-4 shrink-0" aria-hidden="true" />
            Test email
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content
          className={emailPanelClassName}
          forceMount
          value="schedule"
        >
          <InvitationEmailScheduleForm
            key={
              schedule
                ? `${schedule.daysBefore}-${schedule.sendTime}`
                : "new-schedule"
            }
            schedule={schedule}
            disabled={save.isPending}
            saving={save.isPending && changingSchedule}
            error={changingSchedule ? save.error?.message : undefined}
            onSave={(schedule) => save.mutate(schedule)}
          />
        </Tabs.Content>
        <Tabs.Content
          className={emailPanelClassName}
          forceMount
          value="joiners"
        >
          {enabled ? (
            <InvitationEmailJoiners />
          ) : (
            <p className="text-sm text-muted-foreground">
              Turn on invitation email sending to manage joiner preferences.
            </p>
          )}
        </Tabs.Content>
        <Tabs.Content
          className={emailPanelClassName}
          forceMount
          value="directions"
        >
          <InvitationDirectionsForm
            key={directionsOrigin}
            directionsOrigin={directionsOrigin}
            disabled={save.isPending}
            saving={save.isPending && changingDirections}
            saved={save.isSuccess && changingDirections}
            error={changingDirections ? save.error?.message : undefined}
            onSave={(directionsOrigin) => save.mutate({ directionsOrigin })}
          />
        </Tabs.Content>
        <Tabs.Content className={emailPanelClassName} forceMount value="test">
          <InvitationEmailTest from={from} />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  )
}

function InvitationEmailScheduleForm({
  schedule,
  disabled,
  saving,
  error,
  onSave,
}: {
  schedule: InvitationEmailSchedule | null
  disabled: boolean
  saving: boolean
  error?: string
  onSave: (schedule: InvitationEmailSchedule) => void
}) {
  const [daysBefore, setDaysBefore] = useState(
    String(schedule?.daysBefore ?? 1)
  )
  const [sendTime, setSendTime] = useState(schedule?.sendTime ?? "09:00")
  const days = Number(daysBefore)
  const changed =
    days !== schedule?.daysBefore || sendTime !== schedule?.sendTime
  const canSave = !disabled && changed && daysBefore !== "" && sendTime !== ""

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className={sectionHeadingClassName}>Reminder schedule</h2>
        <p className="text-sm text-muted-foreground">
          Times use Malaysia time. Set 0 days to send on the visit day, before
          the visit starts.
        </p>
      </div>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (canSave) onSave({ daysBefore: days, sendTime })
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            Days before
            <input
              className={inputClassName}
              disabled={disabled}
              type="number"
              min={0}
              max={365}
              step={1}
              required
              value={daysBefore}
              onChange={(event) => setDaysBefore(event.target.value)}
            />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            Sending time
            <input
              className={inputClassName}
              disabled={disabled}
              type="time"
              required
              value={sendTime}
              onChange={(event) => setSendTime(event.target.value)}
            />
          </label>
        </div>
        <div className={formActionsClassName}>
          {error ? (
            <p role="alert" className="mr-auto text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button disabled={!canSave} type="submit">
            <Save aria-hidden="true" />
            {saving ? "Saving…" : "Save schedule"}
          </Button>
        </div>
      </form>
    </section>
  )
}

function InvitationDirectionsForm({
  directionsOrigin,
  disabled,
  saving,
  saved,
  error,
  onSave,
}: {
  directionsOrigin: string
  disabled: boolean
  saving: boolean
  saved: boolean
  error?: string
  onSave: (directionsOrigin: string) => void
}) {
  const [draft, setDraft] = useState(directionsOrigin)
  const origin = draft.trim()
  const canSave = !disabled && origin.length > 0 && origin !== directionsOrigin

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className={sectionHeadingClassName}>Google Maps directions</h2>
        <p className="text-sm text-muted-foreground">
          The invitation email links to a driving route from this starting point
          to the shop.
        </p>
      </div>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (canSave) onSave(origin)
        }}
      >
        <label className="grid min-w-0 gap-1 text-sm font-medium">
          Starting point
          <input
            className={inputClassName}
            disabled={disabled}
            maxLength={200}
            required
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
        <div className={formActionsClassName}>
          {error ? (
            <p role="alert" className="mr-auto text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {saved && origin === directionsOrigin ? (
            <p role="status" className="mr-auto text-sm text-muted-foreground">
              Starting point saved.
            </p>
          ) : null}
          <Button disabled={!canSave} type="submit">
            <Save aria-hidden="true" />
            {saving ? "Saving…" : "Save starting point"}
          </Button>
        </div>
      </form>
    </section>
  )
}

function InvitationEmailJoiners() {
  const query = useInvitationEmailJoiners()
  const save = useSaveJoinerEmailPreference()

  return (
    <section className="space-y-4">
      <h2 className={sectionHeadingClassName}>Joiner preferences</h2>
      {query.data ? (
        query.data.joiners.length > 0 ? (
          <ul className="divide-y rounded-lg border">
            {query.data.joiners.map((joiner) => (
              <li
                key={joiner.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 wrap-anywhere">
                  <p className="text-sm font-medium">{joiner.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {joiner.email}
                  </p>
                </div>
                <EmailToggle
                  label={`Invitation emails for ${joiner.name}`}
                  checked={joiner.sendEmail}
                  pending={save.isPending && save.variables.id === joiner.id}
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate({ id: joiner.id, sendEmail: !joiner.sendEmail })
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No joiners yet.</p>
        )
      ) : query.isError ? (
        <EmailSettingsError
          message={query.error.message}
          retry={() => void query.refetch()}
        />
      ) : (
        <p role="status" className="text-sm text-muted-foreground">
          Loading joiners…
        </p>
      )}
      {save.error ? (
        <p role="alert" className="text-sm text-destructive">
          {save.error.message}
        </p>
      ) : null}
    </section>
  )
}

function InvitationEmailTest({ from }: { from: string | null }) {
  const [to, setTo] = useState(defaultTestRecipient)
  const send = useSendInvitationTestEmail()

  return (
    <section className="space-y-5">
      <h2 className={sectionHeadingClassName}>Send a test email</h2>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          if (from && to.trim() && !send.isPending) send.mutate(to.trim())
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-sm font-medium">From</p>
            <p className="flex min-h-10 items-center rounded-md border bg-muted/40 px-3 py-2 text-sm wrap-anywhere">
              {from ?? "SMTP sender unavailable"}
            </p>
          </div>
          <label className="grid min-w-0 gap-1 text-sm font-medium">
            To
            <input
              className={inputClassName}
              disabled={send.isPending}
              maxLength={254}
              onChange={(event) => setTo(event.target.value)}
              required
              type="email"
              value={to}
            />
          </label>
        </div>
        <div className={formActionsClassName}>
          {send.data ? (
            <p role="status" className="mr-auto min-w-0 text-sm wrap-anywhere">
              SMTP accepted the test email to {send.data.to}.
            </p>
          ) : null}
          {send.error ? (
            <p role="alert" className="mr-auto text-sm text-destructive">
              {send.error.message}
            </p>
          ) : null}
          <Button
            disabled={!from || !to.trim() || send.isPending}
            type="submit"
          >
            <Mail aria-hidden="true" />
            {send.isPending ? "Sending…" : "Send test email"}
          </Button>
        </div>
      </form>
    </section>
  )
}

function EmailToggle({
  label,
  checked,
  pending,
  disabled,
  onClick,
}: {
  label: string
  checked: boolean
  pending?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <Button
      aria-checked={checked}
      aria-label={label}
      className="min-w-16"
      disabled={pending || disabled}
      onClick={onClick}
      role="switch"
      type="button"
      variant={checked ? "default" : "outline"}
    >
      {pending ? "Saving…" : checked ? "On" : "Off"}
    </Button>
  )
}

function EmailSettingsError({
  message,
  retry,
}: {
  message: string
  retry: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert" className="text-sm text-destructive">
        {message}
      </p>
      <Button type="button" variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  )
}

const inputClassName =
  "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base focus-visible:outline-2 focus-visible:outline-ring sm:text-sm"
const sectionHeadingClassName = "font-heading text-base font-semibold"
const formActionsClassName =
  "flex flex-wrap items-center justify-end gap-3 border-t pt-4"

export { InvitationEmailSettings }
