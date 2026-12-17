import "dotenv/config"

import { sendEmail } from "./email.service.js"

const [to, subject, text, ...extra] = process.argv.slice(2)
if (
  to === undefined ||
  subject === undefined ||
  text === undefined ||
  extra.length
) {
  console.error(
    'Usage: pnpm --filter api email:send recipient@example.com "Subject" "Message"'
  )
  process.exitCode = 1
} else {
  try {
    const { messageId } = await sendEmail({ to, subject, text })
    console.log(`SMTP accepted the message (${messageId}).`)
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Unable to send email."
    )
    process.exitCode = 1
  }
}
