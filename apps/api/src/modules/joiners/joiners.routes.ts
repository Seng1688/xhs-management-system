import { Router } from "express"

import { requireSession } from "../auth/auth.controller.js"
import {
  createJoinerController,
  deleteJoinerController,
  listJoinersController,
  updateJoinerController,
} from "./joiners.controller.js"

const joinersRouter: ReturnType<typeof Router> = Router()

joinersRouter.get("/", listJoinersController)
joinersRouter.post("/", requireSession, createJoinerController)
joinersRouter.patch("/:id", requireSession, updateJoinerController)
joinersRouter.delete("/:id", requireSession, deleteJoinerController)

export { joinersRouter }
