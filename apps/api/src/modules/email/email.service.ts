import nodemailer from "nodemailer"
import { z } from "zod"

const emailAddress = z.string().trim().pipe(z.email())

const smtpConfigSchema = z.object({
  SMTP_HOST: z.string().trim().min(1),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535),
  SMTP_FROM: emailAddress,
})

const emailMessageSchema = z.object({
  to: emailAddress,
  subject: z
    .string()
    .trim()
    .min(1)
    .regex(/^[^\r\n]+$/),
  text: z.string().refine((text) => text.trim().length > 0),
  html: z.string().optional(),
  attachments: z
    .array(
      z.object({
        filename: z.string(),
        cid: z.string(),
        content: z.instanceof(Buffer),
        contentType: z.literal("image/png"),
      })
    )
    .optional(),
})

type EmailMessage = z.input<typeof emailMessageSchema>

async function sendEmail(input: EmailMessage): Promise<{ messageId: string }> {
  const message = emailMessageSchema.safeParse(input)
  if (!message.success) {
    const fields = message.error.issues.map((issue) => issue.path.join("."))
    throw new Error(`Invalid email message. Check ${fields.join(", ")}.`)
  }

  const { host, port, from, auth } = readSmtpConfig()
  const secure = port === 465
  const transport = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure,
    auth,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  })

  const { messageId } = await transport.sendMail({ from, ...message.data })
  return { messageId }
}

function readSmtpConfig() {
  const config = smtpConfigSchema.safeParse({
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT?.trim() || "587",
    SMTP_FROM: process.env.SMTP_FROM,
  })
  if (!config.success) {
    const fields = config.error.issues.map((issue) => issue.path.join("."))
    throw new Error(`Invalid SMTP configuration. Check ${fields.join(", ")}.`)
  }

  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS
  if (Boolean(user) !== Boolean(pass)) {
    throw new Error("Set SMTP_USER and SMTP_PASS together.")
  }

  const { SMTP_HOST: host, SMTP_PORT: port, SMTP_FROM: from } = config.data
  return { host, port, from, auth: user && pass ? { user, pass } : undefined }
}

function getConfiguredEmailSender() {
  try {
    return readSmtpConfig().from
  } catch {
    return null
  }
}

export { getConfiguredEmailSender, sendEmail, type EmailMessage }
