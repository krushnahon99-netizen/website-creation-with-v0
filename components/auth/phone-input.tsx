'use client'

import { ChevronDown } from 'lucide-react'
import * as Flags from 'country-flag-icons/react/3x2'
import { AsYouType, getExampleNumber, type CountryCode } from 'libphonenumber-js/mobile'
import examples from 'libphonenumber-js/mobile/examples'

export type CountryOption = { code: CountryCode; name: string; dial: string }

type PhoneInputProps = {
  id: string
  countries: CountryOption[]
  country: CountryCode
  value: string
  onCountryChange: (country: CountryCode) => void
  onValueChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  errorId?: string
}

export function PhoneInput({
  id,
  countries,
  country,
  value,
  onCountryChange,
  onValueChange,
  disabled,
  invalid,
  errorId,
}: PhoneInputProps) {
  const placeholder = getExampleNumber(country, examples)?.formatNational() ?? ''
  const Flag = Flags[country as keyof typeof Flags]

  function handleChange(raw: string) {
    // Reformatting while deleting fights the caret around "(" and ")", so only
    // format as the number grows.
    if (raw.length < value.length) {
      onValueChange(raw)
      return
    }
    if (raw.trim().startsWith('+')) {
      const formatter = new AsYouType()
      const formatted = formatter.input(raw)
      const detected = formatter.getCountry()
      if (detected && detected !== country) onCountryChange(detected)
      onValueChange(formatted)
      return
    }
    onValueChange(new AsYouType(country).input(raw))
  }

  return (
    <div
      data-invalid={invalid || undefined}
      className="flex h-10 w-full items-stretch rounded-md border border-input bg-card transition-shadow focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/25 data-invalid:border-destructive data-invalid:ring-destructive/15"
    >
      <div className="relative flex shrink-0 items-center gap-1.5 border-r border-input px-3">
        {Flag ? (
          <Flag aria-hidden="true" className="h-3.5 w-5 rounded-[2px]" />
        ) : (
          <span aria-hidden="true" className="h-3.5 w-5 rounded-[2px] bg-muted" />
        )}
        <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
        <select
          aria-label="Country"
          value={country}
          disabled={disabled}
          onChange={(e) => onCountryChange(e.target.value as CountryCode)}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        >
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {`${c.name} +${c.dial}`}
            </option>
          ))}
        </select>
      </div>
      <label htmlFor={id} className="sr-only">
        Phone number
      </label>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        autoFocus
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onChange={(e) => handleChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className={`min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-subtle disabled:opacity-60 ${invalid ? 'text-destructive' : 'text-foreground'}`}
      />
    </div>
  )
}
