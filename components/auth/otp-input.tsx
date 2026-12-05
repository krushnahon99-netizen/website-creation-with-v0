'use client'

import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'

type OtpInputProps = {
  value: string
  onChange: (value: string) => void
  onComplete?: (code: string) => void
  grouped?: boolean
  disabled?: boolean
  invalid?: boolean
  errorId?: string
}

export function OtpInput({
  value,
  onChange,
  onComplete,
  grouped = false,
  disabled,
  invalid,
  errorId,
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '')

  function commit(nextValue: string) {
    const clean = nextValue.slice(0, 6)
    onChange(clean)
    if (clean.length === 6 && onComplete) {
      onComplete(clean)
    }
  }

  function updateAt(index: number, digit: string) {
    const next = digits.slice()
    next[index] = digit
    commit(next.join(''))
  }

  function handleInput(index: number, raw: string) {
    const clean = raw.replace(/\D/g, '')
    if (!clean) {
      updateAt(index, '')
      return
    }
    if (clean.length > 1) {
      const next = digits.slice()
      for (let i = 0; i < clean.length && index + i < 6; i++) {
        next[index + i] = clean[i]
      }
      const joined = next.join('').slice(0, 6)
      commit(joined)
      const focusIdx = Math.min(index + clean.length, 5)
      inputsRef.current[focusIdx]?.focus()
      return
    }
    updateAt(index, clean)
    if (index < 5) {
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
    } else if (event.key === 'ArrowRight' && index < 5) {
      inputsRef.current[index + 1]?.focus()
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    event.preventDefault()
    commit(pasted)
    inputsRef.current[Math.min(pasted.length, 5)]?.focus()
  }

  const renderCell = (index: number) => (
    <input
      key={index}
      ref={(el) => {
        inputsRef.current[index] = el
      }}
      type="text"
      inputMode="numeric"
      autoComplete={index === 0 ? 'one-time-code' : 'off'}
      autoFocus={index === 0}
      maxLength={6}
      disabled={disabled}
      value={digits[index]}
      aria-label={`Digit ${index + 1} of 6`}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? errorId : undefined}
      onChange={(e) => handleInput(index, e.target.value)}
      onKeyDown={(e) => handleKeyDown(index, e)}
      onPaste={handlePaste}
      className="h-12 w-full rounded-lg border border-input bg-card text-center font-mono text-lg font-medium text-foreground outline-none transition-shadow focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/15 disabled:opacity-60"
    />
  )

  if (grouped) {
    return (
      <div
        className="flex items-center justify-center gap-3.5"
        role="group"
        aria-label="6-digit verification code"
      >
        <div className="grid flex-1 grid-cols-3 gap-2">{[0, 1, 2].map(renderCell)}</div>
        <div className="grid flex-1 grid-cols-3 gap-2">{[3, 4, 5].map(renderCell)}</div>
      </div>
    )
  }

  return (
    <div
      className="grid grid-cols-6 gap-2"
      role="group"
      aria-label="6-digit verification code"
    >
      {[0, 1, 2, 3, 4, 5].map(renderCell)}
    </div>
  )
}
