import { Sparkles } from "lucide-react"

const mascotImageUrl = `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"}/uploads/profile/profile.jpeg`

function LoginHeader() {
  return (
    <div className="relative isolate flex min-h-[460px] flex-col justify-between overflow-hidden bg-primary p-7 text-primary-foreground sm:p-10">
      <div className="absolute -top-24 -right-24 size-72 rounded-full border-[32px] border-primary-foreground/10" />
      <div className="absolute -bottom-24 left-16 size-48 rounded-full bg-orange-300/30 blur-2xl" />

      <div className="relative flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-3 py-1.5 text-sm font-medium backdrop-blur">
          <Sparkles className="size-4" aria-hidden="true" />
          熊的下班生活🐻
        </span>
        <span className="text-xs font-semibold tracking-[0.2em] text-primary-foreground/70 uppercase">
          Creator life
        </span>
      </div>

      <div className="relative z-10 max-w-sm space-y-4">
        <p className="text-sm font-medium text-primary-foreground/70">
          Your creator workspace
        </p>
        <h1 className="font-heading text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          下班以后，
          <br />
          认真生活。
        </h1>
        <p className="max-w-64 text-sm leading-6 text-primary-foreground/75">
          Organize your invitations, visits, and content in one place.
        </p>
      </div>

      <div className="absolute -right-6 -bottom-10 size-72 rotate-6 overflow-hidden rounded-[2rem] border-8 border-primary-foreground/20 bg-primary-foreground shadow-2xl sm:right-8 sm:size-80">
        <img
          alt="熊的下班生活 bear mascot"
          className="size-full object-cover object-[center_52%]"
          src={mascotImageUrl}
        />
      </div>
    </div>
  )
}

export { LoginHeader }
