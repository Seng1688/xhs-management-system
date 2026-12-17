import { sendDueInvitationEmails } from "./invitation-email.service.js"

function startInvitationEmailScheduler() {
  const controller = new AbortController()
  let work: Promise<void> | undefined

  function checkSchedule() {
    if (work || controller.signal.aborted) return

    work = sendDueInvitationEmails(controller.signal)
      .catch((error: unknown) => {
        console.error(
          "Invitation email scheduler check failed",
          error instanceof Error ? error.name : "UnknownError"
        )
      })
      .finally(() => {
        work = undefined
      })
  }

  const timer = setInterval(checkSchedule, 60_000)
  timer.unref()
  checkSchedule()

  return async () => {
    clearInterval(timer)
    controller.abort()
    await work
  }
}

export { startInvitationEmailScheduler }
