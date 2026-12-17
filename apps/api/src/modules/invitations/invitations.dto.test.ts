import assert from "node:assert/strict"
import { test } from "node:test"

import {
  parseCreateInvitationDto,
  parseInvitationFilters,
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

test("invitation listing uses inclusive Malaysia dates with or without a shop search", () => {
  const parsed = parseInvitationFilters({
    startDate: "2026-12-29",
    endDate: "2027-01-04",
    status: "Scheduled",
    limit: "20",
    offset: "20",
  })
  assert.equal(parsed.ok, true)
  assert.equal(parsed.data.search, "")
  assert.equal(parsed.data.status, "Scheduled")
  assert.equal(parsed.data.visitFrom?.toISOString(), "2026-12-28T16:00:00.000Z")
  assert.equal(parsed.data.visitBefore?.toISOString(), "2027-01-04T16:00:00.000Z")
  assert.equal(parsed.data.limit, 20)
  assert.equal(parsed.data.offset, 20)

  const shopOnly = parseInvitationFilters({ search: " Cedar " })
  assert.equal(shopOnly.ok, true)
  assert.equal(shopOnly.data.search, "Cedar")
  assert.equal(shopOnly.data.visitFrom, undefined)
})

test("invalid invitation listing options do not fall back to an unfiltered list", () => {
  for (const query of [
    { startDate: "2026-02-30" },
    { startDate: "2027-01-05", endDate: "2027-01-04" },
    { limit: "0" },
    { offset: "-1" },
  ]) {
    assert.equal(parseInvitationFilters(query).ok, false)
  }
})
