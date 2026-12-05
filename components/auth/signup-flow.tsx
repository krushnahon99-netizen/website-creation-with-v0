'use client'

import { useId, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2, LogOut } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { V0LogoBadge } from '@/components/v0-logo'
import { OtpInput } from './otp-input'
import { COUNTRIES, PhoneInput, type CountryOption } from './phone-input'
import { VercelConfirmModal } from './vercel-confirm-modal'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Step = 'email' | 'email-otp' | 'phone' | 'phone-otp' | 'confirm'

const inputClass =
  'h-11 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground placeholder:text-subtle outline-none transition-shadow focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/15'
const primaryButton =
  'flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60'
const socialButton =
  'flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-card text-base font-medium text-foreground shadow-[0_0_0_1px_var(--hairline)] transition-colors hover:bg-secondary'

const providers = [
  { name: 'Google', icon: null },
  { name: 'GitHub', icon: '/icons/github.svg' },
  { name: 'ChatGPT', icon: '/icons/openai.svg' },
  { name: 'Apple', icon: '/icons/apple.svg' },
] as const

export function SignupFlow() {
  const router = useRouter()
  const ids = { email: useId(), phone: useId(), error: useId() }

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [emailCode, setEmailCode] = useState('')
  const [emailDevCode, setEmailDevCode] = useState<string | undefined>()

  const [country, setCountry] = useState<CountryOption>(COUNTRIES[0])
  const [phoneInput, setPhoneInput] = useState(`${COUNTRIES[0].dialCode} `)
  const [normalizedPhone, setNormalizedPhone] = useState('')
  const [phoneCode, setPhoneCode] = useState('')
  const [phoneDevCode, setPhoneDevCode] = useState<string | undefined>()

  const [flowToken, setFlowToken] = useState('')
  const [handle, setHandle] = useState('')

  const [confirmModalOpen, setConfirmModalOpen] = useState(false)
  const [confirmCode, setConfirmCode] = useState('')
  const [confirmDevCode, setConfirmDevCode] = useState<string | undefined>()
  const [confirmSending, setConfirmSending] = useState(false)

  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function sendEmailCode(targetEmail: string) {
    const res = await fetch('/api/signup-flow/email-code/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: targetEmail }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || 'Unable to send verification code.')
    }
    setEmailDevCode(data.devCode)
  }

  async function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = email.trim().toLowerCase()
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError('Please enter a valid email address.')
      return
    }
    setError(null)
    setNotice(null)
    setLoading(true)
    try {
      await sendEmailCode(trimmed)
      setEmail(trimmed)
      setEmailCode('')
      setStep('email-otp')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue.')
    } finally {
      setLoading(false)
    }
  }

  async function verifyEmailCode(codeToVerify: string) {
    if (loading) return
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/signup-flow/email-code/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: codeToVerify }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Invalid code. Please try again.')
        setLoading(false)
        return
      }
      setFlowToken(data.flowToken)
      setStep('phone')
    } catch {
      setError('Unable to verify code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleCountryChange(next: CountryOption) {
    const previousDial = country.dialCode
    setCountry(next)
    const trimmed = phoneInput.trim()
    if (!trimmed || trimmed === previousDial) {
      setPhoneInput(`${next.dialCode} `)
    } else if (trimmed.startsWith(previousDial)) {
      setPhoneInput(`${next.dialCode}${trimmed.slice(previousDial.length)}`)
    } else if (!trimmed.startsWith('+')) {
      setPhoneInput(`${next.dialCode} ${trimmed}`)
    }
  }

  async function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const raw = phoneInput.trim()
    const withDial = raw.startsWith('+') ? raw : `${country.dialCode}${raw}`
    const digits = withDial.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) {
      setError('Please enter a valid phone number.')
      return
    }

    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/signup-flow/phone-code/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flowToken, phoneNumber: withDial }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Unable to send SMS code.')
        setLoading(false)
        return
      }
      setNormalizedPhone(data.phoneNumber)
      setPhoneDevCode(data.devCode)
      setPhoneCode('')
      setStep('phone-otp')
    } catch {
      setError('Unable to send verification code.')
    } finally {
      setLoading(false)
    }
  }

  async function verifyPhoneCode(codeToVerify: string) {
    if (loading) return
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/signup-flow/phone-code/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flowToken, phoneNumber: normalizedPhone, code: codeToVerify }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Invalid code. Please try again.')
        setLoading(false)
        return
      }
      setFlowToken(data.flowToken)
      setHandle(data.handle)
      setStep('confirm')
    } catch {
      setError('Unable to verify phone code.')
    } finally {
      setLoading(false)
    }
  }

  async function sendFinalVercelOtp() {
    setError(null)
    setConfirmSending(true)
    try {
      const { error: otpError } = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: 'sign-in',
      })
      if (otpError) {
        setError('Unable to start Vercel verification. Please try again.')
        setConfirmSending(false)
        return
      }
      const devRes = await fetch('/api/signup-flow/dev-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const devData = await devRes.json().catch(() => ({}))
      setConfirmDevCode(devData.devCode)
      setConfirmCode('')
      setConfirmModalOpen(true)
    } catch {
      setError('Unable to start Vercel verification. Please try again.')
    } finally {
      setConfirmSending(false)
    }
  }

  async function verifyFinalVercelOtp(codeToVerify: string) {
    if (loading) return
    setError(null)
    setLoading(true)
    try {
      const { error: signInError } = await authClient.signIn.emailOtp({
        email,
        otp: codeToVerify,
      })
      if (signInError) {
        setError('Invalid verification code. Please check and try again.')
        setLoading(false)
        return
      }

      await fetch('/api/signup-flow/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ flowToken }),
      })

      router.push('/chat')
      router.refresh()
    } catch {
      setError('Unable to verify your identity. Please try again.')
      setLoading(false)
    }
  }

  function resetToStart() {
    setStep('email')
    setConfirmModalOpen(false)
    setError(null)
    setNotice(null)
    setEmailCode('')
    setPhoneCode('')
    setConfirmCode('')
    setFlowToken('')
  }

  const isConfirmStep = step === 'confirm'

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-10">
        <div className="flex w-full max-w-[340px] flex-col items-center">
          <Link href="/" aria-label="v0 home" className="rounded-full">
            <V0LogoBadge className="size-20" />
          </Link>

          <h1 className="mt-5 text-center text-[32px] leading-10 font-semibold tracking-[-0.96px]">
            {isConfirmStep ? "Confirm it's you" : 'Sign up for v0'}
          </h1>

          {!isConfirmStep && (
            <p className="mt-2 text-center text-base leading-6 text-foreground/90">
              Sign up for v0 using your Vercel account.
            </p>
          )}

          {/* STEP 1: Email entry */}
          {step === 'email' && (
            <div className="mt-6 flex w-full flex-col">
              <form onSubmit={handleEmailSubmit} noValidate className="flex flex-col gap-3">
                <label htmlFor={ids.email} className="sr-only">
                  Email Address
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
                {error && (
                  <p id={ids.error} role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={loading} className={primaryButton}>
                  {loading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Continuing...
                    </>
                  ) : (
                    'Continue with Email'
                  )}
                </button>
              </form>

              <hr className="my-5 border-border" />

              <div className="flex flex-col gap-3">
                {providers.map(({ name: provider, icon }) => (
                  <button
                    key={provider}
                    type="button"
                    onClick={() =>
                      setNotice(`Continue with ${provider} isn't configured yet. Continue with Email above.`)
                    }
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
                  onClick={() => setNotice('Additional SSO options are coming soon.')}
                  className="flex h-10 w-full items-center justify-center rounded-lg text-base font-medium hover:bg-accent"
                >
                  Show other options
                </button>
              </div>

              <p aria-live="polite" className="mt-2 text-center text-sm text-muted-foreground empty:hidden">
                {notice}
              </p>

              <p className="mt-6 text-center text-base leading-6">
                Already have an account?{' '}
                <Link href="/sign-in" className="text-link hover:underline">
                  Sign In
                </Link>
              </p>
            </div>
          )}

          {/* STEP 2: Email 6-digit code verification */}
          {step === 'email-otp' && (
            <div className="mt-6 flex w-full flex-col items-center">
              <p className="text-center text-sm leading-6 text-muted-foreground">
                {"If you're new to Vercel, we sent a code to "}
                <strong className="font-semibold text-foreground">{email}.</strong>
              </p>

              <div className="mt-6 w-full">
                <OtpInput
                  value={emailCode}
                  onChange={(val) => {
                    setEmailCode(val)
                    if (error) setError(null)
                  }}
                  onComplete={verifyEmailCode}
                  disabled={loading}
                  invalid={Boolean(error)}
                  errorId={ids.error}
                />
              </div>

              {loading && (
                <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Verifying</span>
                </div>
              )}

              {error && (
                <p id={ids.error} role="alert" className="mt-4 text-center text-sm text-destructive">
                  {error}
                </p>
              )}

              {emailDevCode && (
                <div className="mt-5 flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
                  <span>
                    Dev code: <strong className="font-mono text-foreground">{emailDevCode}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setEmailCode(emailDevCode)
                      verifyEmailCode(emailDevCode)
                    }}
                    className="font-medium text-link hover:underline disabled:opacity-50"
                  >
                    Auto-fill
                  </button>
                </div>
              )}

              <div className="mt-6 flex items-center gap-4 text-sm text-muted-foreground">
                <button
                  type="button"
                  disabled={loading || resending}
                  onClick={async () => {
                    setResending(true)
                    setError(null)
                    try {
                      await sendEmailCode(email)
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Unable to resend code.')
                    } finally {
                      setResending(false)
                    }
                  }}
                  className="hover:text-foreground disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend code'}
                </button>
                <span className="text-border" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setStep('email')
                    setError(null)
                  }}
                  className="hover:text-foreground disabled:opacity-50"
                >
                  Change email
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Phone number entry */}
          {step === 'phone' && (
            <form onSubmit={handlePhoneSubmit} noValidate className="mt-6 flex w-full flex-col gap-4">
              <p className="text-center text-sm leading-6 text-muted-foreground">
                To continue signing up, please enter a phone number for verification with a one time
                code.
              </p>

              <PhoneInput
                id={ids.phone}
                countryCode={country.code}
                onCountryChange={handleCountryChange}
                value={phoneInput}
                onChange={(val) => {
                  setPhoneInput(val)
                  if (error) setError(null)
                }}
                disabled={loading}
                invalid={Boolean(error)}
                errorId={ids.error}
              />

              {error && (
                <p id={ids.error} role="alert" className="text-center text-sm text-destructive">
                  {error}
                </p>
              )}

              <button type="submit" disabled={loading} className={primaryButton}>
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Sending code...
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </form>
          )}

          {/* STEP 3b: Phone 6-digit code verification */}
          {step === 'phone-otp' && (
            <div className="mt-6 flex w-full flex-col items-center">
              <p className="text-center text-sm leading-6 text-muted-foreground">
                Enter the one-time code sent to{' '}
                <strong className="font-semibold text-foreground">{normalizedPhone}.</strong>
              </p>

              <div className="mt-6 w-full">
                <OtpInput
                  value={phoneCode}
                  onChange={(val) => {
                    setPhoneCode(val)
                    if (error) setError(null)
                  }}
                  onComplete={verifyPhoneCode}
                  disabled={loading}
                  invalid={Boolean(error)}
                  errorId={ids.error}
                />
              </div>

              {loading && (
                <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Verifying</span>
                </div>
              )}

              {error && (
                <p id={ids.error} role="alert" className="mt-4 text-center text-sm text-destructive">
                  {error}
                </p>
              )}

              {phoneDevCode && (
                <div className="mt-5 flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
                  <span>
                    SMS code: <strong className="font-mono text-foreground">{phoneDevCode}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setPhoneCode(phoneDevCode)
                      verifyPhoneCode(phoneDevCode)
                    }}
                    className="font-medium text-link hover:underline disabled:opacity-50"
                  >
                    Auto-fill
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setStep('phone')
                  setError(null)
                }}
                className="mt-6 text-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                Use a different phone number
              </button>
            </div>
          )}

          {/* STEP 4: Confirm it's you */}
          {step === 'confirm' && (
            <div className="mt-6 flex w-full flex-col items-center">
              <div className="flex w-full flex-col gap-5 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary/70 p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="size-10 shrink-0 rounded-full bg-gradient-to-tr from-[#ec4899] via-[#f43f5e] to-[#f9a8d4] ring-1 ring-border"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{handle}</p>
                      <p className="truncate text-xs text-muted-foreground">{email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetToStart}
                    aria-label="Switch account"
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-base leading-6 text-muted-foreground">
                  Verify your identity to continue to{' '}
                  <strong className="font-semibold text-foreground">v0 Web.</strong>
                </p>

                {error && !confirmModalOpen && (
                  <p role="alert" className="text-sm text-destructive">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={confirmSending}
                  onClick={sendFinalVercelOtp}
                  className={primaryButton}
                >
                  {confirmSending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Continue
                    </>
                  ) : (
                    'Continue'
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={resetToStart}
                className="mt-5 text-base font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="flex min-h-16 items-center justify-center px-6 text-center text-sm leading-6 text-muted-foreground">
        <p>
          By proceeding, you agree to creating a Vercel account subject to our{' '}
          <a href="#" className="text-foreground hover:underline">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="#" className="text-foreground hover:underline">
            Privacy Policy
          </a>
          .
        </p>
      </footer>

      {confirmModalOpen && (
        <VercelConfirmModal
          email={email}
          code={confirmCode}
          onCodeChange={(val) => {
            setConfirmCode(val)
            if (error) setError(null)
          }}
          onComplete={verifyFinalVercelOtp}
          onResend={sendFinalVercelOtp}
          onCancel={() => {
            setConfirmModalOpen(false)
            setError(null)
          }}
          verifying={loading}
          resending={confirmSending}
          error={error}
          devCode={confirmDevCode}
        />
      )}
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38z"
      />
    </svg>
  )
}
