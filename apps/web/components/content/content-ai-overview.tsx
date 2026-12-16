"use client"

import { Sparkles } from "lucide-react"
import * as React from "react"

import { Button } from "@workspace/ui/components/button"

type ContentAiOverviewProps = {
  isGenerating: boolean
  onGenerate: (overview: string) => void
}

function ContentAiOverview({
  isGenerating,
  onGenerate,
}: ContentAiOverviewProps) {
  const [overview, setOverview] = React.useState("")

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isGenerating || !overview.trim()) {
      return
    }

    onGenerate(overview.trim())
  }

  return (
    <form className="flex min-h-0 flex-col" onSubmit={handleSubmit}>
      <div className="min-h-0 overflow-y-auto p-4">
        <label className="grid gap-2 text-sm font-medium">
          Overview
          <textarea
            className="min-h-48 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:min-h-72"
            disabled={isGenerating}
            placeholder="Paste the shop/service overview and your experience..."
            value={overview}
            onChange={(event) => setOverview(event.target.value)}
          />
        </label>
      </div>

      <div className="flex shrink-0 justify-end border-t border-border p-4">
        <Button disabled={isGenerating || !overview.trim()} type="submit">
          <Sparkles aria-hidden="true" />
          {isGenerating ? "Generating..." : "Generate"}
        </Button>
      </div>
    </form>
  )
}

export { ContentAiOverview }
