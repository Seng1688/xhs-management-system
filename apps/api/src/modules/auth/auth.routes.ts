import { Router } from "express"

import {
  loginController,
  logoutController,
  meController,
  requireSession,
} from "./auth.controller.js"

const authRouter: ReturnType<typeof Router> = Router()

authRouter.post("/login", loginController)
authRouter.get("/me", requireSession, meController)
authRouter.post("/logout", logoutController)

export { authRouter }
