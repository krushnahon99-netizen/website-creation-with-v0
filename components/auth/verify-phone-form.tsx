'use client'

import { useId, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/mobile'
import { authClient } from '@/lib/auth-client'
import { OtpInput } from './otp-input'
import { PhoneInput, type CountryOption } from './phone-input'

const CODE_LENGTH = 4

type Step = { name: 'phone' } | { name: 'code'; e164: string; display: string }

type AuthError = { status?: number; message?: string; code?: string } | null

function describeSendError(error: NonNullable<AuthError>) {
  if (error.status === 429) return 'Too many requests - try again in 1 minute.'
  if (error.code === 'INVALID_PHONE_NUMBER') return 'Please enter a valid mobile number.'
  return error.message || "We couldn't send a code right now. Please try again."
}

export function VerifyPhoneForm({ countries }: { countries: CountryOption[] }) {
  const router = useRouter()
  const ids = { phone: useId(), phoneError: useId(), codeError: useId() }

  const [step, setStep] = useState<Step>({ name: 'phone' })
  const [country, setCountry] = useState<CountryCode>('US')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const verifyingRef = useRef(false)

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = parsePhoneNumberFromString(phone, country)
    if (!parsed?.isValid()) {
      setError('Please enter a valid mobile number.')
      return
    }

    setError(null)
    setSending(true)
    const { error: sendError } = await authClient.phoneNumber.sendOtp({ phoneNumber: parsed.number })
    setSending(false)

    if (sendError) {
      setError(describeSendError(sendError))
      return
    }

    setCode('')
    setStep({ name: 'code', e164: parsed.number, display: parsed.formatInternational() })
  }

  function handleCodeChange(next: string) {
    setCode(next)
    if (error) setError(null)
    if (step.name === 'code' && next.length === CODE_LENGTH && next !== code) {
      void verify(step.e164, next)
    }
  }

  async function verify(phoneNumber: string, otp: string) {
    if (verifyingRef.current) return
    verifyingRef.current = true
    setVerifying(true)
    setError(null)

    const { error: verifyError } = await authClient.phoneNumber.verify({
      phoneNumber,
      code: otp,
      updatePhoneNumber: true,
    })

    if (verifyError) {
      verifyingRef.current = false
      setVerifying(false)
      setCode('')
      setError(
        verifyError.code === 'PHONE_NUMBER_EXIST'
          ? 'This phone number is already in use.'
          : verifyError.code === 'TOO_MANY_ATTEMPTS'
            ? 'Too many attempts. Go back and request a new code.'
            : 'Failed to verify code. Try again.',
      )
      return
    }

    router.push('/onboarding')
    router.refresh()
  }

  function handleBack() {
    setStep({ name: 'phone' })
    setCode('')
    setError(null)
  }

  if (step.name === 'code') {
    return (
      <div className="flex flex-col items-center gap-6">
        <p className="text-center text-base leading-6 text-muted-foreground text-pretty">
          A code has been sent to <span className="font-semibold text-foreground">{step.display}</span>. Enter it
          below to complete your sign up.
        </p>

        <div className="flex flex-col items-center gap-3">
          <OtpInput
            value={code}
            onChange={handleCodeChange}
            length={CODE_LENGTH}
            compact
            disabled={verifying}
            invalid={Boolean(error)}
            errorId={ids.codeError}
          />

          {verifying && (
            <p aria-live="polite" className="flex items-center gap-1.5 text-sm text-muted-foreground">
              Verifying
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            </p>
          )}

          {error && (
            <p id={ids.codeError} role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>

        {!verifying && (
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-1 text-sm text-link hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back
          </button>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={handleSend} noValidate className="flex flex-col gap-6">
      <p className="text-center text-base leading-6 text-muted-foreground text-pretty">
        To continue signing up, please enter a phone number for verification with a one time code.
      </p>

      <div className="flex flex-col gap-4">
        <PhoneInput
          id={ids.phone}
          countries={countries}
          country={country}
          value={phone}
          onCountryChange={(next) => {
            setCountry(next)
            if (error) setError(null)
          }}
          onValueChange={(next) => {
            setPhone(next)
            if (error) setError(null)
          }}
          disabled={sending}
          invalid={Boolean(error)}
          errorId={ids.phoneError}
        />

        {error && (
          <p
            id={ids.phoneError}
            role="alert"
            className="flex items-center justify-center gap-1.5 text-center text-sm text-destructive"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={sending}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60"
        >
          {sending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Continue
        </button>
      </div>
    </form>
  )
}
