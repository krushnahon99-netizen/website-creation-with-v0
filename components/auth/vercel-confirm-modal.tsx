'use client'

import { useId } from 'react'
import { Loader2, Mail } from 'lucide-react'
import { OtpInput } from './otp-input'

type VercelConfirmModalProps = {
  email: string
  code: string
  onCodeChange: (code: string) => void
  onComplete: (code: string) => void
  onResend: () => void
  onCancel: () => void
  verifying: boolean
  resending: boolean
  error: string | null
  devCode?: string
}

export function VercelConfirmModal({
  email,
  code,
  onCodeChange,
  onComplete,
  onResend,
  onCancel,
  verifying,
  resending,
  error,
  devCode,
}: VercelConfirmModalProps) {
  const errorId = useId()

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vercel-verify-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-3 backdrop-blur-xs sm:items-center"
    >
      <div className="flex w-full max-w-sm flex-col items-center rounded-2xl border border-border bg-card px-6 pt-7 pb-6 shadow-2xl">
        {/* Concentric rings around mail icon, matching Vercel's identity verification sheet */}
        <div className="relative flex size-24 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-border/50 bg-secondary/20"
          />
          <span
            aria-hidden="true"
            className="absolute inset-3 rounded-full border border-border/70 bg-secondary/40"
          />
          <span className="relative flex size-12 items-center justify-center rounded-full border border-hairline bg-card shadow-xs">
            <Mail className="size-5 text-foreground" aria-hidden="true" />
          </span>
        </div>

        <h2
          id="vercel-verify-title"
          className="mt-4 text-center text-2xl leading-8 font-semibold tracking-tight text-foreground"
        >
          {"Verify It's You on Vercel"}
        </h2>

        <p className="mt-2 text-center text-sm leading-5 text-muted-foreground">
          v0 Web never sees what you enter here. Only verify on vercel.com.
        </p>

        <p className="mt-4 text-center text-sm leading-5 text-muted-foreground">
          Enter the 6-digit code sent to
          <br />
          <span className="font-medium text-foreground">{email}</span>
        </p>

        <div className="mt-5 w-full">
          <OtpInput
            value={code}
            onChange={onCodeChange}
            onComplete={onComplete}
            grouped
            disabled={verifying}
            invalid={Boolean(error)}
            errorId={errorId}
          />
        </div>

        {verifying && (
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Verifying</span>
          </div>
        )}

        {error && (
          <p id={errorId} role="alert" className="mt-3 text-center text-sm text-destructive">
            {error}
          </p>
        )}

        {devCode && (
          <div className="mt-4 flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
            <span>
              Dev code: <strong className="font-mono text-foreground">{devCode}</strong>
            </span>
            <button
              type="button"
              disabled={verifying}
              onClick={() => {
                onCodeChange(devCode)
                onComplete(devCode)
              }}
              className="font-medium text-link hover:underline disabled:opacity-50"
            >
              Auto-fill
            </button>
          </div>
        )}

        <div className="mt-5 flex items-center gap-4 text-sm">
          <button
            type="button"
            disabled={verifying || resending}
            onClick={onResend}
            className="text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
          >
            {resending ? 'Sending...' : 'Resend code'}
          </button>
          <span className="text-border" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            disabled={verifying}
            onClick={onCancel}
            className="text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
