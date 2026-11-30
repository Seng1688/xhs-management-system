import assert from "node:assert/strict"
import { test } from "node:test"

import {
  parseCreateInvitationDto,
  parseUpdateInvitationDto,
} from "./invitations.dto.js"

test("only new invitations require today's visit date or later", (context) => {
  context.mock.timers.enable({
    apis: ["Date"],
    now: new Date("2026-11-29T16:30:00Z"),
  })

  const input = { shopName: "Test shop", status: "Scheduled", visitType: "F&B" }
  const past = { ...input, visitDatetime: "2026-11-29T15:59:00Z" }

  assert.equal(parseCreateInvitationDto(past).ok, false)
  assert.equal(parseUpdateInvitationDto(past).ok, true)
  assert.equal(
    parseCreateInvitationDto({ ...input, visitDatetime: "2026-11-29T16:00:00Z" }).ok,
    true
  )
  assert.equal(parseCreateInvitationDto({ ...input, visitDatetime: null }).ok, true)
  assert.equal(parseCreateInvitationDto(input).ok, true)
})
