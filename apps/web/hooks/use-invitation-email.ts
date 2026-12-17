import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

type InvitationEmailSchedule = { daysBefore: number; sendTime: string }
type InvitationEmailSettings = {
  enabled: boolean
  smtpConfigured: boolean
  from: string | null
  directionsOrigin: string
  schedule: InvitationEmailSchedule | null
}
type JoinerEmailPreference = {
  id: string
  name: string
  email: string
  sendEmail: boolean
}
type JoinerEmailList = { joiners: JoinerEmailPreference[] }

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
const settingsKey = ["invitation-email-settings"] as const
const joinerPreferencesKey = ["invitation-email-joiners"] as const

async function emailRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${apiUrl}/invitation-email${path}`, {
    ...init,
    credentials: "include",
  })
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      message?: string
    } | null
    throw new Error(
      payload?.message ?? "Unable to complete the invitation email request."
    )
  }
  return response.json() as Promise<T>
}

function useInvitationEmailSettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: ({ signal }) =>
      emailRequest<InvitationEmailSettings>("/settings", { signal }),
  })
}

function useSaveInvitationEmailSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      input:
        | { enabled: boolean }
        | InvitationEmailSchedule
        | { directionsOrigin: string }
    ) =>
      emailRequest<InvitationEmailSettings>(
        "enabled" in input
          ? "/settings"
          : "directionsOrigin" in input
            ? "/directions"
            : "/schedule",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        }
      ),
    onSuccess: async (settings) => {
      await queryClient.cancelQueries({ queryKey: settingsKey })
      queryClient.setQueryData(settingsKey, settings)
    },
  })
}

function useInvitationEmailJoiners() {
  return useQuery({
    queryKey: joinerPreferencesKey,
    queryFn: ({ signal }) =>
      emailRequest<JoinerEmailList>("/joiners", { signal }),
  })
}

function useSaveJoinerEmailPreference() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      sendEmail,
    }: Pick<JoinerEmailPreference, "id" | "sendEmail">) =>
      emailRequest<{ joiner: JoinerEmailPreference }>(`/joiners/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sendEmail }),
      }),
    onSuccess: async ({ joiner }) => {
      await queryClient.cancelQueries({ queryKey: joinerPreferencesKey })
      queryClient.setQueryData<JoinerEmailList>(
        joinerPreferencesKey,
        (current) =>
          current && {
            joiners: current.joiners.map((item) =>
              item.id === joiner.id ? joiner : item
            ),
          }
      )
    },
  })
}

function useSendInvitationTestEmail() {
  return useMutation({
    mutationFn: (to: string) =>
      emailRequest<{ to: string }>("/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to }),
      }),
  })
}

export {
  type InvitationEmailSchedule,
  useInvitationEmailJoiners,
  useInvitationEmailSettings,
  useSaveInvitationEmailSettings,
  useSaveJoinerEmailPreference,
  useSendInvitationTestEmail,
}
