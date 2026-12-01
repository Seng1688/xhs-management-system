import assert from "node:assert/strict"
import { test } from "node:test"

import { toolActivity } from "./agent-activity.js"

test("tool activity carries the same call ID across input and result events", () => {
  const call = { toolName: "searchShop", toolCallId: "shop-1" }
  const started = toolActivity(
    {
      ...call,
      args: { query: "Cedar Cafe", __mastraMetadata: { internal: true } },
    },
    "running"
  )
  const finished = toolActivity(
    {
      ...call,
      result: {
        outcome: "unavailable",
        message: "Could not verify shop details.",
        debug: "private",
      },
    },
    "completed"
  )

  assert.equal(started?.status, "running")
  assert.deepEqual(started?.input, { query: "Cedar Cafe" })
  assert.equal(started?.id, finished?.id)
  assert.equal(finished?.status, "failed")
  assert.deepEqual(finished?.output, {
    outcome: "unavailable",
    message: "Could not verify shop details.",
  })
})

test("tool activity keeps loaded skill contents out of the chat", () => {
  const activity = toolActivity(
    {
      toolName: "skill",
      toolCallId: "skill-1",
      args: { name: "invitation-intake" },
      result: { content: "internal instructions" },
    },
    "completed"
  )

  assert.deepEqual(activity?.input, { name: "invitation-intake" })
  assert.equal(activity?.output, undefined)
})
