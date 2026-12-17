import assert from "node:assert/strict"
import { test } from "node:test"

import {
  invitationApprovalSchema,
  invitationUpdateApprovalSchema,
} from "./agent.dto.js"

const invitation = {
  shopName: "Cedar Cafe",
  visitType: "F&B",
  status: "Scheduled",
  visitDatetime: "2027-12-01T17:00:00+08:00",
  contactName: "xhs-Cedar Cafe",
  contactRole: "Agent",
  remarks: "-",
}

test("a Mastra proposal with null optional fields can be shown for approval", () => {
  const parsed = invitationApprovalSchema.parse({
    ...invitation,
    address: "1 Example Road",
    compensation: null,
    contactNumber: null,
    joinerIds: null,
    rawTextBackup: null,
  })

  assert.equal(parsed.address, "1 Example Road")
  assert.equal(parsed.compensation, undefined)
  assert.equal(parsed.contactNumber, undefined)
  assert.equal(parsed.joinerIds, undefined)
  assert.equal(parsed.rawTextBackup, undefined)
})

test("older pending approvals discard the retired source field", () => {
  const parsed = invitationApprovalSchema.parse({
    ...invitation,
    shopSourceUrl: "https://example.test/cedar-cafe",
  })
  assert.deepEqual(parsed, invitationApprovalSchema.parse(invitation))
})

test("approval validation still rejects null required fields and invalid joiner IDs", () => {
  assert.equal(
    invitationApprovalSchema.safeParse({ ...invitation, shopName: null })
      .success,
    false
  )
  assert.equal(
    invitationApprovalSchema.safeParse({
      ...invitation,
      joinerIds: ["invalid"],
    }).success,
    false
  )
})

test("an update preview shows clears and preserves omitted fields and timezone offsets", () => {
  const invitationId = "fbdd4cb6-e3b0-4235-a606-0bba42cbfb67"
  const visitDatetime = "2027-12-01T17:30:00+08:00"
  const preview = invitationUpdateApprovalSchema.parse({
    invitationId,
    changes: { address: null, contactNumber: "", joinerIds: [], visitDatetime },
  })
  assert.deepEqual(preview, {
    invitationId,
    invitation: { contactNumber: null, visitDatetime },
    joinerIds: [],
  })
  assert.equal(
    invitationUpdateApprovalSchema.safeParse({
      invitationId,
      changes: { address: null },
    }).success,
    false
  )
})
