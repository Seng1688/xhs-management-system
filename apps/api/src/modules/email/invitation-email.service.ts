import { and, asc, eq } from "drizzle-orm"
import { z } from "zod"

import { db } from "../../db/client.js"
import {
  invitationEmailDeliveries,
  invitationEmailSettings,
  invitationJoiners,
  invitations,
  joiners,
} from "../../db/schema/index.js"
import { getConfiguredEmailSender, sendEmail } from "./email.service.js"

const settingsId = "default"
const recipientSchema = z.email()
const joinerEmailFields = {
  id: joiners.id,
  name: joiners.name,
  email: joiners.email,
  sendEmail: joiners.sendEmail,
}
const visitTime = new Intl.DateTimeFormat("en-MY", {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: "Asia/Kuala_Lumpur",
})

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
    .select({ enabled: invitationEmailSettings.enabled })
    .from(invitationEmailSettings)
    .where(eq(invitationEmailSettings.id, settingsId))

  const from = getConfiguredEmailSender()
  return {
    enabled: settings?.enabled ?? false,
    smtpConfigured: Boolean(from),
    from,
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

  await db
    .insert(invitationEmailSettings)
    .values({ id: settingsId, enabled })
    .onConflictDoUpdate({
      target: invitationEmailSettings.id,
      set: { enabled },
    })

  return { enabled, smtpConfigured: Boolean(from), from }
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
  if (!getConfiguredEmailSender()) {
    throw new InvitationEmailError(
      409,
      "Configure SMTP on the API before sending a test email."
    )
  }

  try {
    await sendEmail({
      to,
      subject: "XHS invitation email test",
      text: "This is a test email from XHS invitation email settings.",
    })
  } catch (error) {
    const authenticationFailed =
      error instanceof Error && "code" in error && error.code === "EAUTH"
    throw new InvitationEmailError(
      502,
      authenticationFailed
        ? "SMTP rejected the login. Check the API’s SMTP credentials."
        : "The SMTP server did not confirm the test email. Check the SMTP settings and try again."
    )
  }

  return { to }
}

async function sendInvitationEmails(invitationId: string, updatedAt: string) {
  const { enabled, smtpConfigured } = await getInvitationEmailSettings()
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
  const subject = `Visit invitation: ${shopName.replace(/[\r\n]+/g, " ")}`
  const when = `${visitTime.format(visitDatetime)} (Malaysia time)`

  for (const recipient of recipients) {
    const outcome = await sendToJoiner({
      invitationId,
      joinerId: recipient.id,
      visitDatetime,
      to: recipient.email.trim(),
      subject,
      text: [
        `Hi ${recipient.name},`,
        "",
        `You’re invited to visit ${shopName}.`,
        `When: ${when}`,
        ...(address ? [`Where: ${address}`] : []),
      ].join("\n"),
    })
    result[outcome]++
  }

  return result
}

async function sendToJoiner({
  invitationId,
  joinerId,
  visitDatetime,
  to,
  subject,
  text,
}: {
  invitationId: string
  joinerId: string
  visitDatetime: Date
  to: string
  subject: string
  text: string
}) {
  if (!recipientSchema.safeParse(to).success) return "failed"

  const record = and(
    eq(invitationEmailDeliveries.invitationId, invitationId),
    eq(invitationEmailDeliveries.joinerId, joinerId),
    eq(invitationEmailDeliveries.visitDatetime, visitDatetime)
  )
  const [claim] = await db
    .insert(invitationEmailDeliveries)
    .values({ invitationId, joinerId, visitDatetime })
    .onConflictDoNothing()
    .returning({ joinerId: invitationEmailDeliveries.joinerId })

  if (!claim) {
    const [existing] = await db
      .select({ acceptedAt: invitationEmailDeliveries.acceptedAt })
      .from(invitationEmailDeliveries)
      .where(record)
    return existing?.acceptedAt ? "alreadySent" : "unconfirmed"
  }

  try {
    await sendEmail({ to, subject, text })
  } catch (error) {
    // A dropped connection can happen after acceptance. Keep the claim unless
    // the error confirms the mail server did not accept the message.
    if (canRetry(error)) {
      await db.delete(invitationEmailDeliveries).where(record)
      return "failed"
    }
    return "unconfirmed"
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
  return (
    "code" in error &&
    typeof error.code === "string" &&
    ["EDNS", "ETLS", "EAUTH", "ENOAUTH", "EENVELOPE"].includes(error.code)
  )
}

export {
  getInvitationEmailSettings,
  InvitationEmailError,
  listInvitationEmailJoiners,
  saveJoinerEmailPreference,
  saveInvitationEmailSettings,
  sendInvitationEmails,
  sendInvitationTestEmail,
}
