'use client'

import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'

type OtpInputProps = {
  value: string
  onChange: (value: string) => void
  length?: number
  compact?: boolean
  disabled?: boolean
  invalid?: boolean
  errorId?: string
}

export function OtpInput({
  value,
  onChange,
  length = 6,
  compact = false,
  disabled,
  invalid,
  errorId,
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')
  const last = length - 1

  function updateAt(index: number, digit: string) {
    const next = digits.slice()
    next[index] = digit
    onChange(next.join('').slice(0, length))
  }

  function handleInput(index: number, raw: string) {
    const clean = raw.replace(/\D/g, '')
    if (!clean) {
      updateAt(index, '')
      return
    }
    if (clean.length > 1) {
      const next = digits.slice()
      for (let i = 0; i < clean.length && index + i < length; i++) {
        next[index + i] = clean[i]
      }
      onChange(next.join('').slice(0, length))
      const focusIdx = Math.min(index + clean.length, last)
      inputsRef.current[focusIdx]?.focus()
      return
    }
    updateAt(index, clean)
    if (index < last) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        updateAt(index, '')
      } else if (index > 0) {
        updateAt(index - 1, '')
        inputsRef.current[index - 1]?.focus()
      }
      event.preventDefault()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputsRef.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < last) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    event.preventDefault()
    onChange(pasted)
    inputsRef.current[Math.min(pasted.length, last)]?.focus()
  }

  return (
    <div
      className={compact ? 'flex items-center justify-center gap-1.5' : 'flex items-center justify-between gap-2'}
      role="group"
      aria-label={`${length}-digit verification code`}
    >
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputsRef.current[index] = el
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          autoFocus={index === 0}
          maxLength={length}
          disabled={disabled}
          value={digit}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(e) => handleInput(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className={`${compact ? 'size-11 rounded-md' : 'h-12 w-full rounded-lg'} border border-input bg-card text-center font-mono text-lg font-medium text-foreground outline-none transition-shadow focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/15 disabled:opacity-60`}
        />
      ))}
    </div>
  )
}
