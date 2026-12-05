'use client'

import { useActionState } from 'react'
import { completeOnboarding, type OnboardingState } from '@/app/actions/onboarding'
import { GOALS, ROLES } from '@/lib/onboarding-options'

const initialState: OnboardingState = { error: null }

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(completeOnboarding, initialState)

  return (
    <form action={formAction} className="flex flex-col gap-8">
      <OptionGroup name="role" legend="What best describes you?" options={ROLES} />
      <OptionGroup name="goal" legend="What do you want to build first?" options={GOALS} />

      {state.error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mx-auto flex h-10 w-full max-w-80 items-center justify-center rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-[#383838] disabled:opacity-60"
      >
        {pending ? 'Saving...' : 'Continue'}
      </button>
    </form>
  )
}

function OptionGroup({
  name,
  legend,
  options,
}: {
  name: string
  legend: string
  options: readonly { value: string; label: string }[]
}) {
  return (
    <fieldset className="flex flex-col items-center">
      <legend className="mb-3 w-full text-center text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap justify-center gap-2">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input type="radio" name={name} value={option.value} required className="peer sr-only" />
            <span className="flex h-8 items-center rounded-full border border-black/[0.08] bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-4 peer-focus-visible:ring-[#e5e5e5]">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
