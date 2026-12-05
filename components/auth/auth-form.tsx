'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { OtpInput } from './otp-input'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const inputClass =
  'h-10 w-full rounded-md border border-input bg-card px-3 text-base text-foreground placeholder:text-subtle outline-none transition-shadow focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/15'
const primaryButton =
  'flex h-10 w-full items-center justify-center rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60'
const socialButton =
  'flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-card text-base font-medium text-foreground shadow-[0_0_0_1px_var(--hairline)] transition-colors hover:bg-secondary'

const providers = [
  { name: 'Google', icon: null },
  { name: 'GitHub', icon: '/icons/github.svg' },
  { name: 'ChatGPT', icon: '/icons/openai.svg' },
  { name: 'Apple', icon: '/icons/apple.svg' },
] as const

export function AuthForm({ mode }: { mode: 'sign-up' | 'sign-in' }) {
  const router = useRouter()
  const ids = { email: useId(), error: useId() }
  const isSignUp = mode === 'sign-up'

  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  async function handleEmailStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    setError(null)
    setNotice(null)
    setLoading(true)

    const { error: otpError } = await authClient.emailOtp.sendVerificationOtp({
      email: trimmedEmail,
      type: 'sign-in',
    })

    setLoading(false)

    if (otpError) {
      setError("We couldn't send a verification code. Please try again.")
      return
    }

    setCode('')
    setCooldown(30)
    setStep('otp')
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (code.length !== 6) {
      setError('Enter the full 6-digit code sent to your email.')
      return
    }

    setError(null)
    setNotice(null)
    setLoading(true)

    const { error: authError } = await authClient.signIn.emailOtp({
      email: email.trim(),
      otp: code,
    })

    if (authError) {
      setLoading(false)
      setError('Invalid or expired verification code. Please try again.')
      return
    }

    router.push(isSignUp ? '/onboarding' : '/chat')
    router.refresh()
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return
    setError(null)
    setNotice(null)
    setResending(true)

    const { error: otpError } = await authClient.emailOtp.sendVerificationOtp({
      email: email.trim(),
      type: 'sign-in',
    })

    setResending(false)

    if (otpError) {
      setError('Unable to resend code right now. Please try again.')
      return
    }

    setCode('')
    setCooldown(30)
    setNotice('A new 6-digit code has been sent to your email.')
  }

  const errorMessage = error && (
    <p id={ids.error} role="alert" className="text-center text-sm text-destructive">
      {error}
    </p>
  )

  if (step === 'otp') {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex h-10 items-center justify-between gap-3 rounded-md bg-card px-3 shadow-[0_0_0_1px_var(--hairline)]">
          <span className="truncate text-sm">{email.trim()}</span>
          <button
            type="button"
            onClick={() => {
              setStep('email')
              setCode('')
              setError(null)
              setNotice(null)
            }}
            className="flex shrink-0 items-center gap-1 text-sm text-link hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Edit
          </button>
        </div>

        <p className="text-center text-sm leading-relaxed text-muted-foreground">
          Enter the 6-digit verification code sent to your email.
        </p>

        <form onSubmit={handleVerify} noValidate className="flex flex-col gap-4">
          <OtpInput
            value={code}
            onChange={(next) => {
              setCode(next)
              if (error) setError(null)
            }}
            disabled={loading}
            invalid={Boolean(error)}
            errorId={ids.error}
          />

          {errorMessage}

          {notice && !error && (
            <p aria-live="polite" className="text-center text-sm text-muted-foreground">
              {notice}
            </p>
          )}

          <button type="submit" disabled={loading || code.length < 6} className={primaryButton}>
            {loading ? 'Verifying...' : 'Continue'}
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

  return (
    <div className="flex flex-col">
      <form onSubmit={handleEmailStep} noValidate className="flex flex-col gap-3">
        <label htmlFor={ids.email} className="sr-only">
          Email
        </label>
        <input
          id={ids.email}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="Email Address"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? ids.error : undefined}
          className={inputClass}
        />
        {errorMessage}
        <button type="submit" disabled={loading} className={primaryButton}>
          {loading ? 'Sending code...' : 'Continue with Email'}
        </button>
      </form>

      <hr className="my-4 border-border" />

      <div className="flex flex-col gap-3.5">
        {providers.map(({ name: provider, icon }) => (
          <button
            key={provider}
            type="button"
            onClick={() => setNotice(`Continue with ${provider} isn't set up yet. Use email for now.`)}
            className={socialButton}
          >
            {icon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={icon} alt="" className="size-5 invert" />
            ) : (
              <GoogleIcon />
            )}
            Continue with {provider}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setNotice('More sign-in options are coming soon.')}
          className="flex h-10 w-full items-center justify-center rounded-lg text-base font-medium hover:bg-accent"
        >
          Show other options
        </button>
      </div>

      <p aria-live="polite" className="text-center text-sm text-muted-foreground empty:hidden">
        {notice}
      </p>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z" />
    </svg>
  )
}
