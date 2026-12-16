import { LoginForm } from "@/components/auth/login-form"
import { LoginHeader } from "@/components/auth/login-header"

function LoginPage() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#1b0806] p-3 sm:p-8">
      <div className="pointer-events-none absolute top-0 -left-32 size-96 rounded-full bg-primary/35 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-40 size-[32rem] rounded-full bg-orange-400/25 blur-3xl" />
      <section className="relative grid w-full max-w-6xl min-w-0 overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-2xl backdrop-blur sm:rounded-[2rem] md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <LoginHeader />
        <LoginForm />
      </section>
    </main>
  )
}

export { LoginPage }
