import {
  foreignKey,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core"

import { joiners } from "./joiners.js"

const agentInvitationSettings = pgTable("agent_invitation_settings", {
  id: text("id").primaryKey(),
  // Keep the single value readable by API builds from before the group migration.
  defaultJoinerId: uuid("default_joiner_id").references(() => joiners.id, {
    onDelete: "set null",
  }),
})

const agentDefaultJoiners = pgTable(
  "agent_default_joiners",
  {
    settingsId: text("settings_id").notNull(),
    joinerId: uuid("joiner_id")
      .notNull()
      .references(() => joiners.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.settingsId, table.joinerId] }),
    foreignKey({
      name: "agent_default_joiners_settings_fk",
      columns: [table.settingsId],
      foreignColumns: [agentInvitationSettings.id],
    }).onDelete("cascade"),
  ]
)

export { agentDefaultJoiners, agentInvitationSettings }
