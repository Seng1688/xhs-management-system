import { z } from "zod"

import {
  contactRoles,
  invitationStatuses,
  visitTypes,
} from "../../db/schema/index.js"

// Mastra approval snapshots keep Azure's null placeholders for omitted inputs.
const optionalText = z
  .string()
  .nullish()
  .transform((value) => value ?? undefined)

const invitationApprovalShape = {
  shopName: z.string(),
  visitType: z.enum(visitTypes),
  status: z.enum(invitationStatuses),
  visitDatetime: z.iso.datetime({ offset: true }),
  address: optionalText,
  compensation: optionalText,
  contactName: z.string(),
  contactNumber: optionalText,
  contactRole: z.enum(contactRoles),
  joinerIds: z
    .array(z.uuid())
    .nullish()
    .transform((value) => value ?? undefined),
  rawTextBackup: optionalText,
  remarks: z.string(),
}

// Discard the retired source field on pending approvals saved by older agents.
const invitationApprovalSchema = z.preprocess((input) => {
  if (
    input &&
    typeof input === "object" &&
    Object.hasOwn(input, "shopSourceUrl")
  ) {
    return Object.fromEntries(
      Object.entries(input).filter(([key]) => key !== "shopSourceUrl")
    )
  }
  return input
}, z.strictObject(invitationApprovalShape))

type InvitationApproval = z.infer<typeof invitationApprovalSchema>

export {
  invitationApprovalSchema,
  invitationApprovalShape,
  type InvitationApproval,
}
