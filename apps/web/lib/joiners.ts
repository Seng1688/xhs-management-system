type Joiner = {
  createdAt: string
  email: string
  id: string
  name: string
  updatedAt: string
}

type JoinerInput = {
  email: string
  name: string
}

type JoinerUpdate = Partial<JoinerInput>
type JoinerList = { defaultJoinerIds: string[]; joiners: Joiner[] }

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"

async function getJoiners() {
  const response = await fetch(`${apiUrl}/joiners`)

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response))
  }

  const data = (await response.json()) as {
    defaultJoinerId?: string | null
    defaultJoinerIds?: string[]
    joiners: Joiner[]
  }
  return {
    joiners: data.joiners,
    defaultJoinerIds:
      data.defaultJoinerIds ??
      (data.defaultJoinerId ? [data.defaultJoinerId] : []),
  } satisfies JoinerList
}

async function saveAgentDefaultJoiners(defaultJoinerIds: string[]) {
  const response = await fetch("/api/agent/invitation-settings", {
    body: JSON.stringify({ defaultJoinerIds }),
    headers: { "Content-Type": "application/json" },
    method: "PUT",
  })

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response))
  }

  return (await response.json()) as Pick<JoinerList, "defaultJoinerIds">
}

async function createJoiner(input: JoinerInput) {
  const response = await fetch(`${apiUrl}/joiners`, {
    credentials: "include",
    body: JSON.stringify(input),
    headers: {
      "Content-Type": "application/json",
    },
    method: "POST",
  })

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response))
  }

  return (await response.json()) as { joiner: Joiner }
}

async function updateJoiner(id: string, input: JoinerUpdate) {
  const response = await fetch(`${apiUrl}/joiners/${id}`, {
    credentials: "include",
    body: JSON.stringify(input),
    headers: {
      "Content-Type": "application/json",
    },
    method: "PATCH",
  })

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response))
  }

  return (await response.json()) as { joiner: Joiner }
}

async function deleteJoiner(id: string) {
  const response = await fetch(`${apiUrl}/joiners/${id}`, {
    credentials: "include",
    method: "DELETE",
  })

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response))
  }
}

async function getApiErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string }

    return payload.message ?? "Something went wrong."
  } catch {
    return "Something went wrong."
  }
}

export {
  createJoiner,
  deleteJoiner,
  getJoiners,
  saveAgentDefaultJoiners,
  updateJoiner,
  type Joiner,
  type JoinerInput,
  type JoinerList,
  type JoinerUpdate,
}
