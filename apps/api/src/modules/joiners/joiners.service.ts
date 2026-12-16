import { and, asc, DrizzleQueryError, eq } from "drizzle-orm"

import { db } from "../../db/client.js"
import {
  agentDefaultJoiners,
  agentInvitationSettings,
  joiners,
} from "../../db/schema/index.js"
import type { CreateJoinerDto, UpdateJoinerDto } from "./joiners.dto.js"

const duplicateEmailMessage = "A joiner with this email already exists."
const agentInvitationSettingsId = "default"
const joinerFields = {
  id: joiners.id,
  name: joiners.name,
  email: joiners.email,
  createdAt: joiners.createdAt,
  updatedAt: joiners.updatedAt,
}

async function listJoiners() {
  return db
    .select(joinerFields)
    .from(joiners)
    .orderBy(asc(joiners.name), asc(joiners.email))
}

async function listJoinersWithAgentDefaults() {
  const rows = await db
    .select({
      joiner: joinerFields,
      settingsId: agentInvitationSettings.id,
      defaultJoinerId: agentDefaultJoiners.joinerId,
    })
    .from(joiners)
    .leftJoin(
      agentInvitationSettings,
      eq(agentInvitationSettings.id, agentInvitationSettingsId)
    )
    .leftJoin(
      agentDefaultJoiners,
      and(
        eq(agentDefaultJoiners.settingsId, agentInvitationSettings.id),
        eq(agentDefaultJoiners.joinerId, joiners.id)
      )
    )
    .orderBy(asc(joiners.name), asc(joiners.email))

  const people = rows.map(({ joiner }) => joiner)
  const hasSavedDefaults = Boolean(rows[0]?.settingsId)
  const defaults = hasSavedDefaults
    ? rows.filter(({ defaultJoinerId }) => defaultJoinerId !== null)
    : rows.filter(({ joiner }) => joiner.name.trim().toLowerCase() === "sam")
  const defaultJoinerIds =
    hasSavedDefaults || defaults.length === 1
      ? defaults.map(({ joiner }) => joiner.id)
      : []

  return {
    joiners: people,
    defaultJoinerIds,
    defaultJoinerId: defaultJoinerIds[0] ?? null,
  }
}

async function saveAgentDefaultJoiners(defaultJoinerIds: string[]) {
  const defaultJoinerId = defaultJoinerIds[0] ?? null

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(agentInvitationSettings)
        .values({ id: agentInvitationSettingsId, defaultJoinerId })
        .onConflictDoUpdate({
          target: agentInvitationSettings.id,
          set: { defaultJoinerId },
        })

      await tx
        .delete(agentDefaultJoiners)
        .where(eq(agentDefaultJoiners.settingsId, agentInvitationSettingsId))

      if (defaultJoinerIds.length > 0) {
        await tx
          .insert(agentDefaultJoiners)
          .values(
            defaultJoinerIds.map((joinerId) => ({
              settingsId: agentInvitationSettingsId,
              joinerId,
            }))
          )
      }
    })
    return true
  } catch (error) {
    const cause = error instanceof DrizzleQueryError ? error.cause : error
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "23503"
    )
      return false
    throw error
  }
}

async function createJoiner(data: CreateJoinerDto) {
  try {
    const [joiner] = await db
      .insert(joiners)
      .values(data)
      .returning(joinerFields)

    if (!joiner) {
      throw new Error("Failed to create joiner.")
    }

    return joiner
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new JoinerConflictError(duplicateEmailMessage)
    }

    throw error
  }
}

async function updateJoiner(id: string, data: UpdateJoinerDto) {
  try {
    const [joiner] = await db
      .update(joiners)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(joiners.id, id))
      .returning(joinerFields)

    return joiner
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new JoinerConflictError(duplicateEmailMessage)
    }

    throw error
  }
}

async function deleteJoiner(id: string) {
  const [joiner] = await db
    .delete(joiners)
    .where(eq(joiners.id, id))
    .returning({ id: joiners.id })

  return joiner
}

function isUniqueViolation(error: unknown) {
  return Boolean(
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "23505"
  )
}

class JoinerConflictError extends Error {}

export {
  JoinerConflictError,
  createJoiner,
  deleteJoiner,
  listJoiners,
  listJoinersWithAgentDefaults,
  saveAgentDefaultJoiners,
  updateJoiner,
}
