'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { OtpInput } from './otp-input'

type VerifyEmailFormProps = {
  email: string
  initialCode?: string
  initialError?: string
  initialCooldown?: number
}

export function VerifyEmailForm({
  email,
  initialCode,
  initialError,
  initialCooldown = 0,
}: VerifyEmailFormProps) {
  const router = useRouter()
  const errorId = useId()
  const [code, setCode] = useState('')
  const [displayCode, setDisplayCode] = useState<string | undefined>(initialCode)
  const [error, setError] = useState<string | null>(initialError ?? null)
  const [notice, setNotice] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(initialCooldown)
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (code.length !== 6) {
      setError('Enter the full 6-digit code sent to your email.')
      return
    }

    setError(null)
    setNotice(null)
    setVerifying(true)

    const res = await fetch('/api/verify-email/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      setError(data?.error ?? 'Could not verify code. Please try again.')
      setVerifying(false)
      return
    }

    router.push('/onboarding')
    router.refresh()
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return
    setError(null)
    setNotice(null)
    setResending(true)

    const res = await fetch('/api/verify-email/send', { method: 'POST' })
    const data = (await res.json().catch(() => null)) as {
      error?: string
      cooldownSeconds?: number
      code?: string
      alreadyVerified?: boolean
    } | null

    setResending(false)

    if (data?.alreadyVerified) {
      router.push('/onboarding')
      router.refresh()
      return
    }

    if (!res.ok) {
      setError(data?.error ?? 'Unable to resend code right now.')
      if (data?.cooldownSeconds) setCooldown(data.cooldownSeconds)
      return
    }

    if (data?.code) setDisplayCode(data.code)
    setCode('')
    setCooldown(data?.cooldownSeconds ?? 30)
    setNotice('A new 6-digit code has been generated.')
  }

  async function handleChangeEmail() {
    await authClient.signOut()
    router.push('/sign-up')
    router.refresh()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-10 items-center justify-between gap-3 rounded-md bg-card px-3 shadow-[0_0_0_1px_var(--hairline)]">
        <span className="truncate text-sm">{email}</span>
        <button
          type="button"
          onClick={handleChangeEmail}
          className="flex shrink-0 items-center gap-1 text-sm text-link hover:underline"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Change
        </button>
      </div>

      {displayCode && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-secondary/70 px-3 py-2 text-xs text-muted-foreground"
        >
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 shrink-0 text-foreground" aria-hidden="true" />
            Verification code: <strong className="font-mono text-sm text-foreground">{displayCode}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setCode(displayCode)
              setError(null)
            }}
            className="shrink-0 font-medium text-link hover:underline"
          >
            Auto-fill
          </button>
        </div>
      )}

      <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
        <OtpInput
          value={code}
          onChange={(next) => {
            setCode(next)
            if (error) setError(null)
          }}
          disabled={verifying}
          invalid={Boolean(error)}
          errorId={errorId}
        />

        {error && (
          <p id={errorId} role="alert" className="text-center text-sm text-destructive">
            {error}
          </p>
        )}

        {notice && !error && (
          <p aria-live="polite" className="text-center text-sm text-muted-foreground">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={verifying || code.length < 6}
          className="flex h-10 w-full items-center justify-center rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60"
        >
          {verifying ? 'Verifying...' : 'Continue'}
        </button>
      </form>

      <div className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
        <span>{"Didn't receive a code?"}</span>
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0 || resending}
          className="inline-flex items-center gap-1 font-medium text-link hover:underline disabled:text-subtle disabled:no-underline"
        >
          <RefreshCw className={`size-3.5 ${resending ? 'animate-spin' : ''}`} aria-hidden="true" />
          {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend'}
        </button>
      </div>
    </div>
  )
}
