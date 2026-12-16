import { Router } from "express"

import { analyzeInvitationController } from "./ai.controller.js"

const aiRouter: ReturnType<typeof Router> = Router()

aiRouter.post("/invitations/analyze", analyzeInvitationController)

export { aiRouter }
