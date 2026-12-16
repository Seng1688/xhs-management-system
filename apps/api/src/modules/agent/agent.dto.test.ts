import assert from "node:assert/strict"
import { test } from "node:test"

import { invitationApprovalSchema } from "./agent.dto.js"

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
    shopSourceUrl: "https://example.test/cedar-cafe",
  })

  assert.equal(parsed.address, "1 Example Road")
  assert.equal(parsed.compensation, undefined)
  assert.equal(parsed.contactNumber, undefined)
  assert.equal(parsed.joinerIds, undefined)
  assert.equal(parsed.rawTextBackup, undefined)
  assert.equal(parsed.shopSourceUrl, "https://example.test/cedar-cafe")
})

test("the shop source can be omitted and must use HTTP or HTTPS when supplied", () => {
  assert.equal(invitationApprovalSchema.parse(invitation).shopSourceUrl, undefined)
  assert.equal(
    invitationApprovalSchema.safeParse({
      ...invitation,
      shopSourceUrl: "file:///tmp/shop",
    }).success,
    false
  )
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
