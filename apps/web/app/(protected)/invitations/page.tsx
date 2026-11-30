import { InvitationsPage } from "@/components/invitations/invitations-page"

type InvitationsRouteProps = {
  searchParams: Promise<{ view?: string | string[] }>
}

export default async function Page({ searchParams }: InvitationsRouteProps) {
  const { view } = await searchParams

  return (
    <InvitationsPage initialView={view === "calendar" ? "calendar" : "list"} />
  )
}
