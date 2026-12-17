import {
  and,
  asc,
  eq,
  gt,
  gte,
  isNotNull,
  isNull,
  lte,
  notExists,
  or,
  sql,
} from "drizzle-orm"
import { z } from "zod"

import { db } from "../../db/client.js"
import {
  defaultDirectionsOrigin,
  invitationEmailDeliveries,
  invitationEmailSettings,
  invitationJoiners,
  invitations,
  joiners,
} from "../../db/schema/index.js"
import {
  getConfiguredEmailSender,
  sendEmail,
  type EmailMessage,
} from "./email.service.js"
import {
  buildInvitationEmail,
  visitTimeZone,
} from "./invitation-email-template.js"

const settingsId = "default"
const recipientSchema = z.email()
const retryDelayMs = 15 * 60_000
const maxEmailsPerCheck = 30
const deliveryKey = [
  invitationEmailDeliveries.invitationId,
  invitationEmailDeliveries.joinerId,
  invitationEmailDeliveries.visitDatetime,
]
const joinerEmailFields = {
  id: joiners.id,
  name: joiners.name,
  email: joiners.email,
  sendEmail: joiners.sendEmail,
}

type InvitationEmailSchedule = { daysBefore: number; sendTime: string }
type SavedSettings = Pick<
  typeof invitationEmailSettings.$inferSelect,
  "enabled" | "daysBefore" | "sendTime" | "directionsOrigin"
>

class InvitationEmailError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

async function getInvitationEmailSettings() {
  const [settings] = await db
    .select()
    .from(invitationEmailSettings)
    .where(eq(invitationEmailSettings.id, settingsId))

  return formatSettings(settings, getConfiguredEmailSender())
}

function formatSettings(
  settings: SavedSettings | undefined,
  from: string | null
) {
  return {
    enabled: settings?.enabled ?? false,
    smtpConfigured: Boolean(from),
    from,
    directionsOrigin: settings?.directionsOrigin ?? defaultDirectionsOrigin,
    schedule:
      settings?.daysBefore != null && settings.sendTime
        ? {
            daysBefore: settings.daysBefore,
            sendTime: settings.sendTime.slice(0, 5),
          }
        : null,
  }
}

async function saveInvitationEmailSettings(enabled: boolean) {
  const from = getConfiguredEmailSender()
  if (enabled && !from) {
    throw new InvitationEmailError(
      409,
      "Configure SMTP on the API before enabling invitation emails."
    )
  }

  const [settings] = await db
    .insert(invitationEmailSettings)
    .values({ id: settingsId, enabled })
    .onConflictDoUpdate({
      target: invitationEmailSettings.id,
      set: {
        enabled,
        scheduleActiveSince: sql`CASE WHEN ${enabled} AND NOT ${invitationEmailSettings.enabled}
          THEN now() ELSE ${invitationEmailSettings.scheduleActiveSince} END`,
      },
    })
    .returning()

  return formatSettings(settings, from)
}

async function saveInvitationEmailSchedule({
  daysBefore,
  sendTime,
}: InvitationEmailSchedule) {
  const [settings] = await db
    .insert(invitationEmailSettings)
    .values({
      id: settingsId,
      daysBefore,
      sendTime,
      scheduleActiveSince: sql`now()`,
    })
    .onConflictDoUpdate({
      target: invitationEmailSettings.id,
      set: {
        daysBefore,
        sendTime,
        scheduleActiveSince: sql`CASE WHEN ${invitationEmailSettings.daysBefore} IS DISTINCT FROM ${daysBefore}
          OR ${invitationEmailSettings.sendTime} IS DISTINCT FROM ${sendTime}::time
          THEN now() ELSE ${invitationEmailSettings.scheduleActiveSince} END`,
      },
    })
    .returning()

  return formatSettings(settings, getConfiguredEmailSender())
}

async function saveInvitationDirectionsOrigin(directionsOrigin: string) {
  const [settings] = await db
    .insert(invitationEmailSettings)
    .values({ id: settingsId, directionsOrigin })
    .onConflictDoUpdate({
      target: invitationEmailSettings.id,
      set: { directionsOrigin },
    })
    .returning()

  return formatSettings(settings, getConfiguredEmailSender())
}

function listInvitationEmailJoiners() {
  return db
    .select(joinerEmailFields)
    .from(joiners)
    .orderBy(asc(joiners.name), asc(joiners.email))
}

async function saveJoinerEmailPreference(id: string, sendEmail: boolean) {
  const [joiner] = await db
    .update(joiners)
    .set({ sendEmail, updatedAt: new Date() })
    .where(eq(joiners.id, id))
    .returning(joinerEmailFields)

  if (!joiner) throw new InvitationEmailError(404, "Joiner not found.")
  return joiner
}

async function sendInvitationTestEmail(to: string) {
  const { smtpConfigured, directionsOrigin } =
    await getInvitationEmailSettings()
  if (!smtpConfigured) {
    throw new InvitationEmailError(
      409,
      "Configure SMTP on the API before sending a test email."
    )
  }

  let message: EmailMessage
  try {
    message = buildInvitationEmail({
      to,
      recipientName: "Sam",
      shopName: "yoo noodle menjalara",
      address: "12 Jalan Telawi, Bangsar, Kuala Lumpur",
      directionsOrigin,
      visitDatetime: new Date("2030-06-15T15:00:00+08:00"),
      test: true,
    })
  } catch (error) {
    console.error(
      "Invitation test email template failed",
      emailErrorDetails(error)
    )
    throw new InvitationEmailError(
      500,
      "The API could not build the invitation email. Check the template assets in the API image."
    )
  }

  try {
    await sendEmail(message)
  } catch (error) {
    const details = emailErrorDetails(error)
    console.error("Invitation test email SMTP failed", details)
    throw new InvitationEmailError(502, smtpFailureMessage(details))
  }

  return { to }
}

function emailErrorDetails(error: unknown) {
  if (!(error instanceof Error)) return {}

  const code =
    "code" in error &&
    typeof error.code === "string" &&
    /^[A-Z0-9_]{1,24}$/.test(error.code)
      ? error.code
      : undefined
  const responseCode =
    "responseCode" in error &&
    typeof error.responseCode === "number" &&
    Number.isInteger(error.responseCode) &&
    error.responseCode >= 400 &&
    error.responseCode <= 599
      ? error.responseCode
      : undefined

  const command =
    "command" in error &&
    typeof error.command === "string" &&
    /^[A-Z0-9_ -]{1,24}$/.test(error.command)
      ? error.command
      : undefined
  const timeoutType =
    "timeoutType" in error &&
    typeof error.timeoutType === "string" &&
    /^[A-Z0-9_]{1,24}$/.test(error.timeoutType)
      ? error.timeoutType
      : undefined

  return { code, responseCode, command, timeoutType }
}

function smtpFailureMessage({
  code,
  responseCode,
}: ReturnType<typeof emailErrorDetails>) {
  switch (code) {
    case "EAUTH":
      return "SMTP rejected the login. Check the API’s SMTP credentials."
    case "EDNS":
      return "The API could not resolve the SMTP hostname. Check SMTP_HOST and the container’s DNS."
    case "ETLS":
      return "The API could not establish a secure SMTP connection. Check the SMTP port and TLS settings."
    case "ETIMEDOUT":
      return "The SMTP connection timed out before the server confirmed the email. Check SMTP access from the API container."
  }

  if (responseCode) {
    return `The SMTP provider rejected the test email (SMTP ${responseCode}). Check the provider’s mail logs.`
  }
  if (code === "ECONNECTION" || code === "ESOCKET") {
    return `The SMTP connection failed before the server confirmed the email (${code}). Check SMTP access from the API container.`
  }
  return "The SMTP server did not confirm the test email. Check the API logs for the error code."
}

async function sendInvitationEmails(invitationId: string, updatedAt: string) {
  const { enabled, smtpConfigured, directionsOrigin } =
    await getInvitationEmailSettings()
  if (!enabled || !smtpConfigured) {
    throw new InvitationEmailError(
      409,
      "Enable invitation emails and configure SMTP before sending."
    )
  }

  const rows = await db
    .select({
      invitation: {
        address: invitations.address,
        shopName: invitations.shopName,
        status: invitations.status,
        updatedAt: invitations.updatedAt,
        visitDatetime: invitations.visitDatetime,
      },
      recipient: { id: joiners.id, email: joiners.email, name: joiners.name },
    })
    .from(invitations)
    .leftJoin(
      invitationJoiners,
      eq(invitationJoiners.invitationId, invitations.id)
    )
    .leftJoin(
      joiners,
      and(
        eq(joiners.id, invitationJoiners.joinerId),
        eq(joiners.sendEmail, true)
      )
    )
    .where(eq(invitations.id, invitationId))

  const invitation = rows[0]?.invitation
  if (!invitation) throw new InvitationEmailError(404, "Invitation not found.")
  if (invitation.updatedAt.toISOString() !== updatedAt) {
    throw new InvitationEmailError(
      409,
      "This invitation has changed. Reopen it before sending."
    )
  }
  const { address, shopName, status, visitDatetime } = invitation
  if (status !== "Scheduled" || !visitDatetime) {
    throw new InvitationEmailError(
      409,
      "Save a scheduled visit date and time before sending."
    )
  }

  const recipients = rows.flatMap(({ recipient }) =>
    recipient ? [recipient] : []
  )

  if (recipients.length === 0) {
    throw new InvitationEmailError(
      409,
      "There are no assigned joiners eligible for email."
    )
  }

  const result = { sent: 0, alreadySent: 0, failed: 0, unconfirmed: 0 }
  for (const recipient of recipients) {
    const outcome = await sendVisitEmail(
      { invitationId, visitDatetime, shopName, address, directionsOrigin },
      recipient
    )
    result[outcome]++
  }

  return result
}

async function sendDueInvitationEmails(
  signal: AbortSignal,
  now = () => new Date()
) {
  if (!getConfiguredEmailSender()) return
  if (
    process.env.NODE_ENV === "production" &&
    !process.env.AUTH_SESSION_SECRET?.trim()
  )
    return

  // Use the local calendar date of the visit before subtracting reminder days.
  const dueAt = sql<Date>`(((${invitations.visitDatetime} AT TIME ZONE ${visitTimeZone})::date
    - ${invitationEmailSettings.daysBefore}) + ${invitationEmailSettings.sendTime}) AT TIME ZONE ${visitTimeZone}`

  for (let sent = 0; sent < maxEmailsPerCheck && !signal.aborted; sent++) {
    const checkedAt = now()
    const [due] = await db
      .select({
        invitationId: invitations.id,
        visitDatetime: invitations.visitDatetime,
        shopName: invitations.shopName,
        address: invitations.address,
        directionsOrigin: invitationEmailSettings.directionsOrigin,
        recipient: { id: joiners.id, email: joiners.email, name: joiners.name },
      })
      .from(invitations)
      .innerJoin(
        invitationJoiners,
        eq(invitationJoiners.invitationId, invitations.id)
      )
      .innerJoin(joiners, eq(joiners.id, invitationJoiners.joinerId))
      .innerJoin(
        invitationEmailSettings,
        eq(invitationEmailSettings.id, settingsId)
      )
      .where(
        and(
          eq(invitationEmailSettings.enabled, true),
          eq(invitations.status, "Scheduled"),
          eq(invitations.emailReminderAuthorized, true),
          eq(joiners.sendEmail, true),
          gt(invitations.visitDatetime, checkedAt),
          lte(dueAt, checkedAt),
          gte(dueAt, invitationEmailSettings.scheduleActiveSince),
          notExists(
            db
              .select({ joinerId: invitationEmailDeliveries.joinerId })
              .from(invitationEmailDeliveries)
              .where(
                and(
                  eq(invitationEmailDeliveries.invitationId, invitations.id),
                  eq(invitationEmailDeliveries.joinerId, joiners.id),
                  eq(
                    invitationEmailDeliveries.visitDatetime,
                    invitations.visitDatetime
                  ),
                  or(
                    isNull(invitationEmailDeliveries.retryAt),
                    gt(invitationEmailDeliveries.retryAt, checkedAt)
                  )
                )
              )
          )
        )
      )
      .orderBy(asc(dueAt), asc(invitations.id), asc(joiners.id))
      .limit(1)

    if (!due?.visitDatetime || signal.aborted) break
    await sendVisitEmail(
      { ...due, visitDatetime: due.visitDatetime },
      due.recipient,
      checkedAt
    )
  }
}

function sendVisitEmail(
  {
    invitationId,
    visitDatetime,
    shopName,
    address,
    directionsOrigin,
  }: {
    invitationId: string
    visitDatetime: Date
    shopName: string
    address: string | null
    directionsOrigin: string
  },
  recipient: { id: string; email: string; name: string },
  scheduledAt?: Date
) {
  return sendToJoiner(
    {
      invitationId,
      joinerId: recipient.id,
      visitDatetime,
      message: buildInvitationEmail({
        to: recipient.email.trim(),
        recipientName: recipient.name,
        shopName,
        address,
        directionsOrigin,
        visitDatetime,
      }),
    },
    scheduledAt
  )
}

async function sendToJoiner(
  {
    invitationId,
    joinerId,
    visitDatetime,
    message,
  }: {
    invitationId: string
    joinerId: string
    visitDatetime: Date
    message: EmailMessage
  },
  scheduledAt?: Date
) {
  const record = and(
    eq(invitationEmailDeliveries.invitationId, invitationId),
    eq(invitationEmailDeliveries.joinerId, joinerId),
    eq(invitationEmailDeliveries.visitDatetime, visitDatetime)
  )
  const [claim] = await db
    .insert(invitationEmailDeliveries)
    .values({ invitationId, joinerId, visitDatetime })
    .onConflictDoUpdate({
      target: deliveryKey,
      set: { retryAt: null },
      setWhere: and(
        isNull(invitationEmailDeliveries.acceptedAt),
        scheduledAt
          ? lte(invitationEmailDeliveries.retryAt, scheduledAt)
          : isNotNull(invitationEmailDeliveries.retryAt)
      ),
    })
    .returning({ joinerId: invitationEmailDeliveries.joinerId })

  if (!claim) {
    const [existing] = await db
      .select({ acceptedAt: invitationEmailDeliveries.acceptedAt })
      .from(invitationEmailDeliveries)
      .where(record)
    return existing?.acceptedAt ? "alreadySent" : "unconfirmed"
  }

  let rejected = !recipientSchema.safeParse(message.to).success
  if (!rejected) {
    try {
      await sendEmail(message)
    } catch (error) {
      const retryable = canRetry(error)
      if (scheduledAt) {
        console.error("Scheduled invitation email SMTP failed", {
          invitationId,
          ...emailErrorDetails(error),
          retryable,
        })
      }
      // Keep the claim when SMTP may have accepted the message before a disconnect.
      if (!retryable) return "unconfirmed"
      rejected = true
    }
  }

  if (rejected) {
    if (scheduledAt) {
      await db
        .update(invitationEmailDeliveries)
        .set({ retryAt: new Date(scheduledAt.getTime() + retryDelayMs) })
        .where(record)
    } else {
      await db.delete(invitationEmailDeliveries).where(record)
    }
    return "failed"
  }

  await db
    .update(invitationEmailDeliveries)
    .set({ acceptedAt: new Date() })
    .where(record)
  return "sent"
}

function canRetry(error: unknown) {
  if (!(error instanceof Error)) return false
  if ("responseCode" in error && typeof error.responseCode === "number") {
    return error.responseCode >= 400 && error.responseCode < 600
  }
  if ("syscall" in error && error.syscall === "connect") return true
  if (!("code" in error) || typeof error.code !== "string") return false
  if (error.code === "ETIMEDOUT" && "timeoutType" in error) {
    return (
      error.timeoutType === "CONNECT_TIMEOUT" ||
      error.timeoutType === "GREETING_TIMEOUT" ||
      error.timeoutType === "UPGRADE_TIMEOUT"
    )
  }
  return ["EDNS", "ETLS", "EAUTH", "ENOAUTH", "EENVELOPE"].includes(error.code)
}

export {
  getInvitationEmailSettings,
  InvitationEmailError,
  listInvitationEmailJoiners,
  saveInvitationDirectionsOrigin,
  saveJoinerEmailPreference,
  saveInvitationEmailSchedule,
  saveInvitationEmailSettings,
  sendDueInvitationEmails,
  sendInvitationEmails,
  sendInvitationTestEmail,
}
