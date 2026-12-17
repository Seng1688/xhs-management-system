import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

import { invitations } from "./invitations.js"
import { joiners } from "./joiners.js"

const defaultDirectionsOrigin = "Metro Prima"

const invitationEmailSettings = pgTable("invitation_email_settings", {
  id: text("id").primaryKey(),
  enabled: boolean("enabled").default(false).notNull(),
  directionsOrigin: text("directions_origin")
    .default(defaultDirectionsOrigin)
    .notNull(),
  daysBefore: integer("days_before"),
  sendTime: time("send_time", { precision: 0 }),
  scheduleActiveSince: timestamp("schedule_active_since", {
    withTimezone: true,
  }),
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
    retryAt: timestamp("retry_at", { withTimezone: true }),
  },
  (table) => [
    primaryKey({
      name: "invitation_email_deliveries_pk",
      columns: [table.invitationId, table.joinerId, table.visitDatetime],
    }),
  ]
)

export {
  defaultDirectionsOrigin,
  invitationEmailDeliveries,
  invitationEmailSettings,
}
