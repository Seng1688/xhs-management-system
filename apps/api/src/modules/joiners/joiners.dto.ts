import { z } from "zod"

import type { NewJoiner } from "../../db/schema/index.js"
import { parseDto, type DtoParseResult } from "../common/dto.js"

type CreateJoinerDto = Pick<NewJoiner, "email" | "name">
type UpdateJoinerDto = Partial<CreateJoinerDto>

const requiredText = (message: string) =>
  z
    .string({
      error: message,
    })
    .trim()
    .min(1, message)

const emailSchema = requiredText("Email is required.")
  .email("Email is invalid.")
  .transform((email) => email.toLowerCase())

const createJoinerSchema = z.object({
  email: emailSchema,
  name: requiredText("Name is required."),
})

const updateJoinerSchema = z
  .object({
    email: emailSchema.optional(),
    name: requiredText("Name is required.").optional(),
  })
  .refine((value) => value.email !== undefined || value.name !== undefined, {
    message: "At least one field is required.",
  })

function parseCreateJoinerDto(body: unknown): DtoParseResult<CreateJoinerDto> {
  const parsed = parseDto(createJoinerSchema, body)

  if (parsed.ok === false) {
    return {
      message: parsed.message,
      ok: false,
    }
  }

  return {
    data: parsed.data as CreateJoinerDto,
    ok: true,
  }
}

function parseUpdateJoinerDto(body: unknown): DtoParseResult<UpdateJoinerDto> {
  const parsed = parseDto(updateJoinerSchema, body)

  if (parsed.ok === false) {
    return {
      message: parsed.message,
      ok: false,
    }
  }

  return {
    data: parsed.data,
    ok: true,
  }
}

export {
  parseCreateJoinerDto,
  parseUpdateJoinerDto,
  type CreateJoinerDto,
  type UpdateJoinerDto,
}
