import {
  boolean,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { invitations } from "./invitations.js"
import { joiners } from "./joiners.js"

const invitationEmailSettings = pgTable("invitation_email_settings", {
  id: text("id").primaryKey(),
  enabled: boolean("enabled").default(false).notNull(),
})

const invitationEmailDeliveries = pgTable(
  "invitation_email_deliveries",
  {
    invitationId: uuid("invitation_id")
      .notNull()
      .references(() => invitations.id, { onDelete: "cascade" }),
    joinerId: uuid("joiner_id")
      .notNull()
      .references(() => joiners.id, { onDelete: "cascade" }),
    visitDatetime: timestamp("visit_datetime", {
      withTimezone: true,
    }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  },
  (table) => [
    primaryKey({
      name: "invitation_email_deliveries_pk",
      columns: [table.invitationId, table.joinerId, table.visitDatetime],
    }),
  ]
)

export { invitationEmailDeliveries, invitationEmailSettings }
