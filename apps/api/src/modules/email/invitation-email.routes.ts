import { Router, type ErrorRequestHandler, type RequestHandler } from "express"
import { z } from "zod"

import { requireSession } from "../auth/auth.controller.js"
import { parseDto } from "../common/dto.js"
import {
  getInvitationEmailSettings,
  InvitationEmailError,
  listInvitationEmailJoiners,
  saveInvitationDirectionsOrigin,
  saveInvitationEmailSchedule,
  saveJoinerEmailPreference,
  saveInvitationEmailSettings,
  sendInvitationEmails,
  sendInvitationTestEmail,
} from "./invitation-email.service.js"

const invitationEmailRouter: ReturnType<typeof Router> = Router()
const settingsSchema = z.strictObject({ enabled: z.boolean() })
const directionsSchema = z.strictObject({
  directionsOrigin: z
    .string()
    .trim()
    .min(1, "Enter a starting point.")
    .max(200, "Use at most 200 characters for the starting point."),
})
const scheduleSchema = z.strictObject({
  daysBefore: z.number().int().min(0).max(365),
  sendTime: z
    .string()
    .regex(
      /^(?:[01]\d|2[0-3]):[0-5]\d$/,
      "Enter a sending time in HH:mm format."
    ),
})
const joinerPreferenceSchema = z.strictObject({ sendEmail: z.boolean() })
const testEmailSchema = z.strictObject({
  to: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email("Enter a valid recipient email address.")),
})
const sendSchema = z.strictObject({ updatedAt: z.iso.datetime() })

const requireJson: RequestHandler = (req, res, next) => {
  if (!req.is("application/json")) {
    res.status(415).json({ message: "Send the request as JSON." })
    return
  }
  next()
}

invitationEmailRouter.use((_req, res, next) => {
  res.set("Cache-Control", "no-store")
  if (
    process.env.NODE_ENV === "production" &&
    !process.env.AUTH_SESSION_SECRET?.trim()
  ) {
    res.status(503).json({
      message: "Set AUTH_SESSION_SECRET on the API to use invitation emails.",
    })
    return
  }
  next()
}, requireSession)

invitationEmailRouter.get("/settings", async (_req, res) => {
  res.json(await getInvitationEmailSettings())
})

invitationEmailRouter.put("/settings", requireJson, async (req, res) => {
  const parsed = parseDto(settingsSchema, req.body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.message })
    return
  }

  res.json(await saveInvitationEmailSettings(parsed.data.enabled))
})

invitationEmailRouter.put("/schedule", requireJson, async (req, res) => {
  const parsed = parseDto(scheduleSchema, req.body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.message })
    return
  }

  res.json(await saveInvitationEmailSchedule(parsed.data))
})

invitationEmailRouter.put("/directions", requireJson, async (req, res) => {
  const parsed = parseDto(directionsSchema, req.body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.message })
    return
  }

  res.json(await saveInvitationDirectionsOrigin(parsed.data.directionsOrigin))
})

invitationEmailRouter.get("/joiners", async (_req, res) => {
  res.json({ joiners: await listInvitationEmailJoiners() })
})

invitationEmailRouter.put("/joiners/:id", requireJson, async (req, res) => {
  const id = z.uuid().safeParse(req.params.id)
  const parsed = parseDto(joinerPreferenceSchema, req.body)
  if (!id.success || !parsed.ok) {
    res
      .status(400)
      .json({ message: "A valid joiner ID and email preference are required." })
    return
  }

  res.json({
    joiner: await saveJoinerEmailPreference(id.data, parsed.data.sendEmail),
  })
})

invitationEmailRouter.post("/test", requireJson, async (req, res) => {
  const parsed = parseDto(testEmailSchema, req.body)
  if (!parsed.ok) {
    res.status(400).json({ message: parsed.message })
    return
  }

  res.json(await sendInvitationTestEmail(parsed.data.to))
})

invitationEmailRouter.post(
  "/invitations/:id/send",
  requireJson,
  async (req, res) => {
    const id = z.uuid().safeParse(req.params.id)
    const parsed = parseDto(sendSchema, req.body)
    if (!id.success || !parsed.ok) {
      res.status(400).json({
        message: "A valid invitation ID and saved version are required.",
      })
      return
    }

    res.json(await sendInvitationEmails(id.data, parsed.data.updatedAt))
  }
)

const handleEmailError: ErrorRequestHandler = (error, _req, res, next) => {
  if (error instanceof InvitationEmailError) {
    res.status(error.status).json({ message: error.message })
    return
  }
  next(error)
}

invitationEmailRouter.use(handleEmailError)

export { invitationEmailRouter }
