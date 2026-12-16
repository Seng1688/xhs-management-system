import { Sparkles } from "lucide-react"
import Image from "next/image"

import bearAvatar from "@/components/agent/assistant-bear.webp"

function LoginHeader() {
  return (
    <div className="relative isolate flex min-w-0 items-center justify-between gap-3 overflow-hidden bg-primary p-4 text-primary-foreground sm:p-7 md:min-h-[460px] md:flex-col md:items-stretch md:gap-5 md:p-10">
      <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full border-[32px] border-primary-foreground/10" />
      <div className="pointer-events-none absolute -bottom-24 left-16 size-48 rounded-full bg-orange-300/30 blur-2xl" />

      <div className="relative min-w-0 space-y-2 md:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-2.5 py-1 text-xs font-medium backdrop-blur sm:gap-2 sm:px-3 sm:py-1.5 sm:text-sm">
            <Sparkles
              className="size-3.5 shrink-0 sm:size-4"
              aria-hidden="true"
            />
            熊的下班生活🐻
          </span>
          <span className="hidden text-xs font-semibold tracking-[0.2em] text-primary-foreground/70 uppercase lg:block">
            Creator life
          </span>
        </div>

        <div className="max-w-sm md:space-y-3">
          <p className="hidden text-sm font-medium text-primary-foreground/70 md:block">
            Your creator workspace
          </p>
          <h1 className="font-heading text-lg leading-tight font-semibold tracking-tight sm:text-2xl md:text-4xl lg:text-5xl">
            下班以后，
            <br className="hidden md:block" />
            认真生活。
          </h1>
          <p className="hidden max-w-64 text-sm leading-6 text-primary-foreground/75 md:block">
            Organize your invitations, visits, and content in one place.
          </p>
        </div>
      </div>

      <Image
        src={bearAvatar}
        alt="Bear mascot"
        loading="eager"
        sizes="(min-width: 1024px) 192px, (min-width: 768px) 160px, (min-width: 640px) 96px, 64px"
        className="relative size-16 shrink-0 rounded-2xl border-2 border-primary-foreground/20 object-cover shadow-lg sm:size-24 md:size-40 md:self-end lg:size-48"
      />
    </div>
  )
}

export { LoginHeader }
