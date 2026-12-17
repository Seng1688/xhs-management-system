import "dotenv/config"

import { app } from "./app.js"
import { pool } from "./db/client.js"
import { logMastraConnection } from "./modules/agent/agent.service.js"
import { startInvitationEmailScheduler } from "./modules/email/invitation-email-scheduler.js"

const port = Number(process.env.PORT ?? 4000)

const server = app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`)
  void logMastraConnection()
})
const stopEmailScheduler = startInvitationEmailScheduler()
const shutdown = async () => {
  const emailWork = stopEmailScheduler()
  server.close(async () => {
    await emailWork
    await pool.end()
    process.exit(0)
  })
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)
