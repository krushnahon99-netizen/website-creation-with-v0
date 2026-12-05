'use client'

import { ChevronDown } from 'lucide-react'

export type CountryOption = {
  code: string
  name: string
  dialCode: string
  short: string
}

export const COUNTRIES: CountryOption[] = [
  { code: 'US', name: 'United States', dialCode: '+1', short: 'US' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', short: 'UK' },
  { code: 'IN', name: 'India', dialCode: '+91', short: 'IN' },
  { code: 'CA', name: 'Canada', dialCode: '+1', short: 'CA' },
  { code: 'AU', name: 'Australia', dialCode: '+61', short: 'AU' },
  { code: 'DE', name: 'Germany', dialCode: '+49', short: 'DE' },
  { code: 'FR', name: 'France', dialCode: '+33', short: 'FR' },
  { code: 'JP', name: 'Japan', dialCode: '+81', short: 'JP' },
  { code: 'SG', name: 'Singapore', dialCode: '+65', short: 'SG' },
  { code: 'BR', name: 'Brazil', dialCode: '+55', short: 'BR' },
  { code: 'NL', name: 'Netherlands', dialCode: '+31', short: 'NL' },
  { code: 'ES', name: 'Spain', dialCode: '+34', short: 'ES' },
]

type PhoneInputProps = {
  id: string
  countryCode: string
  onCountryChange: (country: CountryOption) => void
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  errorId?: string
}

export function PhoneInput({
  id,
  countryCode,
  onCountryChange,
  value,
  onChange,
  disabled,
  invalid,
  errorId,
}: PhoneInputProps) {
  const selected = COUNTRIES.find((c) => c.code === countryCode) ?? COUNTRIES[0]

  return (
    <div
      className={`flex h-11 w-full items-stretch overflow-hidden rounded-lg border bg-card transition-shadow focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/25 ${
        invalid ? 'border-destructive ring-destructive/15' : 'border-input'
      }`}
    >
      <div className="relative flex shrink-0 items-center border-r border-border px-2.5">
        <label htmlFor={`${id}-country`} className="sr-only">
          Country calling code
        </label>
        <span className="pointer-events-none flex items-center gap-1.5 text-sm font-medium text-foreground">
          <span className="font-mono text-xs text-muted-foreground">{selected.short}</span>
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
        </span>
        <select
          id={`${id}-country`}
          disabled={disabled}
          value={selected.code}
          onChange={(e) => {
            const next = COUNTRIES.find((c) => c.code === e.target.value)
            if (next) onCountryChange(next)
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          aria-label="Country"
        >
          {COUNTRIES.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name} ({country.dialCode})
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
        onChange={(e) => onChange(e.target.value)}
        placeholder={`${selected.dialCode} 7576 984730`}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className="w-full bg-transparent px-3 text-base text-foreground placeholder:text-subtle outline-none disabled:opacity-60"
      />
    </div>
  )
}
