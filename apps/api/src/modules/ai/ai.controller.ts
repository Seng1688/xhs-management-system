import type { RequestHandler } from "express"

import { parseAnalyzeInvitationDto } from "./ai.dto.js"
import { analyzeInvitation } from "./ai.service.js"

const analyzeInvitationController: RequestHandler = async (req, res, next) => {
  try {
    const parsed = parseAnalyzeInvitationDto(req.body)

    if (parsed.ok === false) {
      res.status(400).json({ message: parsed.message })
      return
    }

    res.json(await analyzeInvitation(parsed.data))
  } catch (error) {
    next(error)
  }
}

export { analyzeInvitationController }
