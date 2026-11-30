import { LoginForm } from "@/components/auth/login-form"
import { LoginHeader } from "@/components/auth/login-header"

function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#1b0806] px-4 py-8 sm:p-8">
      <div className="pointer-events-none absolute top-0 -left-32 size-96 rounded-full bg-primary/35 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-40 size-[32rem] rounded-full bg-orange-400/25 blur-3xl" />
      <section className="relative grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/15 bg-white/10 shadow-2xl backdrop-blur md:grid-cols-[1.1fr_0.9fr]">
        <LoginHeader />
        <LoginForm />
      </section>
    </main>
  )
}

export { LoginPage }
