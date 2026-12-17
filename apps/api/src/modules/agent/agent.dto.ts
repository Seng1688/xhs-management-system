import { z } from "zod"

import {
  contactRoles,
  invitationStatuses,
  visitTypes,
} from "../../db/schema/index.js"
import { parseUpdateInvitationDto } from "../invitations/invitations.dto.js"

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

const invitationUpdateApprovalSchema = z
  .strictObject({
    invitationId: z.uuid(),
    changes: z.partialRecord(
      z.enum(Object.keys(invitationApprovalShape)),
      z.unknown()
    ),
  })
  .transform(({ invitationId, changes }, context) => {
    // Null placeholders are omitted by the tool. Empty strings explicitly clear nullable fields.
    const patch = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value != null)
    )
    const parsed = parseUpdateInvitationDto(patch)
    if (!parsed.ok || Object.keys(patch).length === 0) {
      context.addIssue({
        code: "custom",
        message: parsed.ok ? "Provide at least one change." : parsed.message,
      })
      return z.NEVER
    }
    const { visitDatetime, ...fields } = parsed.data.invitation
    return {
      invitationId,
      invitation: {
        ...fields,
        ...(visitDatetime === null && { visitDatetime: null }),
        ...(visitDatetime &&
          typeof patch.visitDatetime === "string" && {
            visitDatetime: patch.visitDatetime,
          }),
      },
      joinerIds: parsed.data.joinerIds,
    }
  })

export {
  invitationApprovalSchema,
  invitationApprovalShape,
  invitationUpdateApprovalSchema,
  type InvitationApproval,
}
