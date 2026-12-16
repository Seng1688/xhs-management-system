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

const invitationApprovalSchema = z.strictObject({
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
  shopSourceUrl: z
    .url({ protocol: /^https?$/ })
    .nullish()
    .transform((value) => value ?? undefined),
})

type InvitationApproval = z.infer<typeof invitationApprovalSchema>

export { invitationApprovalSchema, type InvitationApproval }
