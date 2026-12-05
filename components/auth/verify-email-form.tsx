'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { OtpInput } from './otp-input'

type VerifyEmailFormProps = {
  email: string
  mode: 'sign-up' | 'sign-in'
  initialCooldown?: number
  initialNotice?: string
}

export function VerifyEmailForm({
  email,
  mode,
  initialCooldown = 0,
  initialNotice,
}: VerifyEmailFormProps) {
  const router = useRouter()
  const errorId = useId()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(initialNotice ?? null)
  const [cooldown, setCooldown] = useState(initialCooldown)
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const verifyingRef = useRef(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (code.length !== 6) {
      setError('Enter the full 6-digit code sent to your email.')
      return
    }
    void verifyCode(code)
  }

  function handleCodeChange(next: string) {
    setCode(next)
    if (error) setError(null)
    if (next.length === 6 && next !== code) {
      void verifyCode(next)
    }
  }

  async function verifyCode(otp: string) {
    if (verifyingRef.current) return
    verifyingRef.current = true

    setError(null)
    setNotice(null)
    setVerifying(true)

    const { error: authError } = await authClient.signIn.emailOtp({
      email,
      otp,
    })

    if (authError) {
      verifyingRef.current = false
      setError('Invalid or expired verification code. Please try again.')
      setVerifying(false)
      return
    }

    router.push(mode === 'sign-up' ? '/verify-phone' : '/chat')
    router.refresh()
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return
    setError(null)
    setNotice(null)
    setResending(true)

    const { error: otpError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: 'sign-in',
    })

    setResending(false)

    if (otpError) {
      setError(otpError.message || 'Unable to resend code right now. Please try again.')
      return
    }

    setCode('')
    setCooldown(30)
    setNotice('A new 6-digit code has been sent to your email.')
  }

  function handleChangeEmail() {
    router.push(mode === 'sign-in' ? '/sign-in' : '/sign-up')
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

      <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
        <OtpInput
          value={code}
          onChange={handleCodeChange}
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
