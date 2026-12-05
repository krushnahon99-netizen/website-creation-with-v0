'use client'

import { useId, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 8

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
  const ids = { email: useId(), name: useId(), password: useId(), error: useId() }
  const isSignUp = mode === 'sign-up'

  const [step, setStep] = useState<'email' | 'details'>('email')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function handleEmailStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    setError(null)
    setNotice(null)
    setStep('details')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSignUp && !name.trim()) return setError('Please enter your name.')
    if (password.length < MIN_PASSWORD)
      return setError(`Password must be at least ${MIN_PASSWORD} characters.`)

    setError(null)
    setLoading(true)
    const trimmedEmail = email.trim()

    const { error: authError } = isSignUp
      ? await authClient.signUp.email({ email: trimmedEmail, password, name: name.trim() })
      : await authClient.signIn.email({ email: trimmedEmail, password })

    if (authError) {
      setLoading(false)
      setError(
        isSignUp
          ? "We couldn't create your account. Try a different email or sign in instead."
          : 'Incorrect email or password.',
      )
      return
    }

    router.push(isSignUp ? '/verify-email' : '/chat')
    router.refresh()
  }

  const errorMessage = error && (
    <p id={ids.error} role="alert" className="text-sm text-destructive">
      {error}
    </p>
  )

  if (step === 'details') {
    return (
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <div className="flex h-10 items-center justify-between gap-3 rounded-md bg-card px-3 shadow-[0_0_0_1px_var(--hairline)]">
          <span className="truncate text-sm">{email}</span>
          <button
            type="button"
            onClick={() => {
              setStep('email')
              setError(null)
            }}
            className="flex shrink-0 items-center gap-1 text-sm text-link hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Edit
          </button>
        </div>

        {isSignUp && (
          <>
            <label htmlFor={ids.name} className="sr-only">
              Name
            </label>
            <input
              id={ids.name}
              autoComplete="name"
              autoFocus
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </>
        )}

        <label htmlFor={ids.password} className="sr-only">
          Password
        </label>
        <input
          id={ids.password}
          type="password"
          autoFocus={!isSignUp}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          placeholder={isSignUp ? `Password (${MIN_PASSWORD}+ characters)` : 'Password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-describedby={error ? ids.error : undefined}
          className={inputClass}
        />

        {errorMessage}

        <button type="submit" disabled={loading} className={`${primaryButton} mt-1`}>
          {loading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Log In'}
        </button>
      </form>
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
        <button type="submit" className={primaryButton}>
          Continue with Email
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
