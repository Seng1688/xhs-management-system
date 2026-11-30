"use client"

import { LoaderCircle, LockKeyhole, User } from "lucide-react"
import { useRouter } from "next/navigation"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"

import { authSessionQueryKey } from "@/hooks/use-auth-session"
import { useLoginMutation } from "@/hooks/use-login-mutation"
import { Button } from "@workspace/ui/components/button"

function LoginForm() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const loginMutation = useLoginMutation()
  const [username, setUsername] = React.useState("")
  const [password, setPassword] = React.useState("")

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    loginMutation.mutate(
      {
        password,
        username,
      },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: authSessionQueryKey })
          router.push("/dashboard")
        },
      }
    )
  }

  return (
    <form
      className="flex flex-col justify-center gap-8 bg-white p-7 text-zinc-950 sm:p-10"
      onSubmit={onSubmit}
    >
      <div className="space-y-3">
        <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">
          Welcome back
        </p>
        <h2 className="font-heading text-3xl font-semibold tracking-tight">
          继续你的精彩生活
        </h2>
        <p className="text-sm leading-6 text-zinc-500">
          Enter your username and password to continue.
        </p>
      </div>

      <div className="space-y-4">
        <label className="grid gap-2 text-sm font-medium" htmlFor="username">
          Username
          <span className="relative">
            <User
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="username"
              name="username"
              autoComplete="username"
              className="h-12 w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-3 pl-10 text-sm transition-colors outline-none placeholder:text-zinc-400 focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20"
              placeholder="admin"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </span>
        </label>

        <label className="grid gap-2 text-sm font-medium" htmlFor="password">
          Password
          <span className="relative">
            <LockKeyhole
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="password"
              name="password"
              autoComplete="current-password"
              className="h-12 w-full rounded-xl border border-zinc-200 bg-zinc-50 pr-3 pl-10 text-sm transition-colors outline-none placeholder:text-zinc-400 focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20"
              placeholder="Enter your password"
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </span>
        </label>
      </div>

      {loginMutation.isError ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {loginMutation.error.message}
        </p>
      ) : null}

      {loginMutation.isSuccess ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
          Signed in successfully.
        </p>
      ) : null}

      <Button
        className="h-12 w-full rounded-xl shadow-lg shadow-primary/25"
        disabled={loginMutation.isPending}
        size="lg"
        type="submit"
      >
        {loginMutation.isPending ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : null}
        Sign in to workspace
      </Button>
    </form>
  )
}

export { LoginForm }
