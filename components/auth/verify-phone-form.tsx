'use client'

import { useId, useRef, useState, useTransition, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CircleAlert, Loader2 } from 'lucide-react'
import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js'
import { sendPhoneCode, skipPhoneStep, verifyPhoneCode } from '@/app/actions/phone'
import { OtpInput } from './otp-input'
import { PhoneInput, type CountryOption } from './phone-input'

const CODE_LENGTH = 4

const primaryButton =
  'flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60'
const ghostButton =
  'flex h-10 w-full items-center justify-center rounded-lg text-base font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-60'

type VerifyPhoneFormProps = {
  countries: CountryOption[]
  defaultCountry: CountryCode
}

export function VerifyPhoneForm({ countries, defaultCountry }: VerifyPhoneFormProps) {
  const router = useRouter()
  const errorId = useId()
  const [stage, setStage] = useState<'phone' | 'code'>('phone')
  const [country, setCountry] = useState<CountryCode>(defaultCountry)
  const [phone, setPhone] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [skipping, startSkip] = useTransition()
  const verifyingRef = useRef(false)
  const busy = sending || verifying || skipping

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = parsePhoneNumberFromString(phone, country)
    if (!parsed?.isPossible()) {
      setError('Enter a valid phone number.')
      return
    }

    setError(null)
    setSending(true)
    const result = await sendPhoneCode(parsed.number)
    setSending(false)

    if (!result.ok) {
      setError(result.error)
      return
    }
    setSentTo(parsed.formatInternational())
    setCode('')
    setStage('code')
  }

  function handleCodeChange(next: string) {
    setCode(next)
    if (error) setError(null)
    if (next.length === CODE_LENGTH && next !== code) void verify(next)
  }

  async function verify(otp: string) {
    if (verifyingRef.current) return
    verifyingRef.current = true
    setVerifying(true)

    const result = await verifyPhoneCode(otp)
    if (!result.ok) {
      verifyingRef.current = false
      setVerifying(false)
      setError(result.error)
      return
    }
    router.push('/onboarding')
    router.refresh()
  }

  function handleBack() {
    setStage('phone')
    setCode('')
    setError(null)
  }

  function handleSkip() {
    setError(null)
    startSkip(() => skipPhoneStep())
  }

  const errorMessage = error && (
    <p id={errorId} role="alert" className="flex items-center justify-center gap-1.5 text-sm text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
      {error}
    </p>
  )

  if (stage === 'code') {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-center text-base leading-6 text-muted-foreground text-pretty">
          A code has been sent to <span className="font-semibold text-foreground">{sentTo}</span>. Enter
          it below to complete your sign up.
        </p>
        <OtpInput
          value={code}
          onChange={handleCodeChange}
          length={CODE_LENGTH}
          disabled={verifying}
          invalid={Boolean(error)}
          errorId={errorId}
        />
        {errorMessage}
        {verifying && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            Verifying
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          </p>
        )}
        <button
          type="button"
          onClick={handleBack}
          disabled={verifying}
          className="flex items-center gap-1 rounded-sm text-sm text-link hover:underline disabled:opacity-60"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSend} noValidate className="flex flex-col gap-3">
      <p className="mb-1 text-center text-base leading-6 text-muted-foreground text-pretty">
        To continue signing up, please enter a phone number for verification with a one time code.
      </p>
      <PhoneInput
        countries={countries}
        country={country}
        onCountryChange={setCountry}
        value={phone}
        onChange={(next) => {
          setPhone(next)
          if (error) setError(null)
        }}
        disabled={busy}
        invalid={Boolean(error)}
        errorId={errorId}
      />
      {errorMessage}
      <button type="submit" disabled={busy} className={primaryButton}>
        {sending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        {sending ? 'Sending code...' : 'Continue'}
      </button>
      <button type="button" onClick={handleSkip} disabled={busy} className={ghostButton}>
        {skipping ? 'Skipping...' : 'Skip for now'}
      </button>
    </form>
  )
}
