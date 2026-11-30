import { useJoiners } from "@/hooks/use-joiners"

type InvitationJoinerFilterProps = {
  value?: string
  onValueChange: (value: string | undefined) => void
}

function InvitationJoinerFilter({
  value,
  onValueChange,
}: InvitationJoinerFilterProps) {
  const joinersQuery = useJoiners()
  const joiners = joinersQuery.data?.joiners ?? []

  return (
    <label>
      <span className="sr-only">Joiner</span>
      <select
        aria-label="Joiner"
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        disabled={joinersQuery.isLoading}
        value={value ?? ""}
        onChange={(event) => onValueChange(event.target.value || undefined)}
      >
        <option value="">All joiners</option>
        {joiners.map((joiner) => (
          <option key={joiner.id} value={joiner.id}>
            {joiner.name}
          </option>
        ))}
      </select>
    </label>
  )
}

export { InvitationJoinerFilter }
