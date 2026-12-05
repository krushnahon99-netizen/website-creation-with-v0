'use client'

import { useId, useMemo } from 'react'
import { ChevronDown } from 'lucide-react'
import { AsYouType, getExampleNumber, type CountryCode } from 'libphonenumber-js'
import examples from 'libphonenumber-js/mobile/examples'

export type CountryOption = { code: CountryCode; name: string; dialCode: string }

type PhoneInputProps = {
  countries: CountryOption[]
  country: CountryCode
  onCountryChange: (country: CountryCode) => void
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  errorId?: string
}

export function PhoneInput({
  countries,
  country,
  onCountryChange,
  value,
  onChange,
  disabled,
  invalid,
  errorId,
}: PhoneInputProps) {
  const selectId = useId()
  const inputId = useId()
  const selected = countries.find((c) => c.code === country)
  const placeholder = useMemo(
    () => getExampleNumber(country, examples)?.formatNational() ?? 'Phone number',
    [country],
  )

  function handleChange(raw: string) {
    // Reformatting on delete would re-add the separator the user just removed.
    if (raw.length < value.length) {
      onChange(raw)
      return
    }
    if (raw.trim().startsWith('+')) {
      const formatter = new AsYouType()
      const formatted = formatter.input(raw)
      const detected = formatter.getCountry()
      if (detected && detected !== country) onCountryChange(detected)
      onChange(formatted)
      return
    }
    onChange(new AsYouType(country).input(raw))
  }

  return (
    <div
      aria-invalid={invalid || undefined}
      className="flex h-10 w-full items-center rounded-md border border-input bg-card text-base text-foreground transition-shadow focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/15 aria-invalid:text-destructive"
    >
      <div className="relative flex h-full shrink-0 items-center gap-1 border-r border-input pr-2 pl-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/flags/${country}.svg`} alt="" width={21} height={14} className="h-3.5 w-5 rounded-xs object-cover" />
        <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
        <label htmlFor={selectId} className="sr-only">
          Country, currently {selected?.name ?? country}
        </label>
        <select
          id={selectId}
          value={country}
          disabled={disabled}
          onChange={(e) => {
            const next = e.target.value as CountryCode
            onCountryChange(next)
            onChange(value.trim().startsWith('+') ? '' : value)
          }}
          className="absolute inset-0 cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
        >
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} (+{c.dialCode})
            </option>
          ))}
        </select>
      </div>
      <label htmlFor={inputId} className="sr-only">
        Phone number
      </label>
      <input
        id={inputId}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        autoFocus
        disabled={disabled}
        placeholder={placeholder}
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-inherit outline-none placeholder:text-subtle disabled:opacity-60"
      />
    </div>
  )
}
