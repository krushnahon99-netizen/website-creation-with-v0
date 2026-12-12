'use client'

import { useActionState, useId, useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { completeOnboarding, type OnboardingState } from '@/app/actions/onboarding'
import { EXPERIENCE_LEVELS, GOALS, PLANS, ROLES } from '@/lib/onboarding-options'

const initialState: OnboardingState = { error: null }
const TOTAL_STEPS = 3

type OnboardingFormProps = {
  defaultWorkspaceName: string
}

export function OnboardingForm({ defaultWorkspaceName }: OnboardingFormProps) {
  const [state, formAction, pending] = useActionState(completeOnboarding, initialState)
  const workspaceInputId = useId()
  const termsCheckboxId = useId()

  const [step, setStep] = useState(1)
  const [plan, setPlan] = useState<string>('hobby')
  const [workspaceName, setWorkspaceName] = useState(defaultWorkspaceName)
  const [role, setRole] = useState<string>('')
  const [goal, setGoal] = useState<string>('')
  const [experience, setExperience] = useState<string>('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)

  function handleNext() {
    if (step === 1) {
      if (!workspaceName.trim()) {
        setStepError('Please enter a workspace or team name.')
        return
      }
      setStepError(null)
      setStep(2)
      return
    }
    if (step === 2) {
      if (!role || !goal || !experience) {
        setStepError('Please answer all three questions to continue.')
        return
      }
      setStepError(null)
      setStep(3)
    }
  }

  const selectedPlan = PLANS.find((p) => p.value === plan) ?? PLANS[0]
  const selectedRole = ROLES.find((r) => r.value === role)
  const selectedGoal = GOALS.find((g) => g.value === goal)
  const displayError = stepError ?? state.error

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="workspaceName" value={workspaceName} />
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="goal" value={goal} />
      <input type="hidden" name="experience" value={experience} />

      <div className="flex items-center justify-center gap-2" aria-label={`Step ${step} of ${TOTAL_STEPS}`}>
        {Array.from({ length: TOTAL_STEPS }, (_, idx) => {
          const stepNumber = idx + 1
          const active = stepNumber <= step
          return (
            <span
              key={stepNumber}
              className={`h-1 w-12 rounded-full transition-colors ${active ? 'bg-primary' : 'bg-hairline'}`}
            />
          )
        })}
      </div>
      <p className="-mt-4 text-center text-xs font-medium text-muted-foreground">
        Step {step} of {TOTAL_STEPS}
      </p>

      {step === 1 && (
        <div className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-center text-sm font-medium">Choose your plan</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PLANS.map((option) => {
                const selected = plan === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setPlan(option.value)
                      setStepError(null)
                    }}
                    className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-primary bg-secondary text-foreground'
                        : 'border-hairline bg-card text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-base font-semibold text-foreground">{option.label}</span>
                      <span className="rounded-full border border-hairline bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {option.badge}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">{option.description}</p>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <label htmlFor={workspaceInputId} className="text-sm font-medium text-foreground">
              {plan === 'pro' ? 'Team Name' : 'Workspace Name'}
            </label>
            <input
              id={workspaceInputId}
              type="text"
              value={workspaceName}
              onChange={(e) => {
                setWorkspaceName(e.target.value)
                if (stepError) setStepError(null)
              }}
              placeholder={plan === 'pro' ? 'Acme Studio' : "Alex's Projects"}
              maxLength={80}
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-base text-foreground placeholder:text-subtle outline-none transition-shadow focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/25"
            />
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-6">
          <PillGroup
            legend="What best describes you?"
            options={ROLES}
            value={role}
            onChange={(val) => {
              setRole(val)
              setStepError(null)
            }}
          />
          <PillGroup
            legend="What do you want to build first?"
            options={GOALS}
            value={goal}
            onChange={(val) => {
              setGoal(val)
              setStepError(null)
            }}
          />
          <PillGroup
            legend="How familiar are you with AI coding tools?"
            options={EXPERIENCE_LEVELS}
            value={experience}
            onChange={(val) => {
              setExperience(val)
              setStepError(null)
            }}
          />
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 rounded-xl border border-hairline bg-card p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Plan</span>
              <span className="font-medium text-foreground">
                {selectedPlan.label} ({selectedPlan.badge})
              </span>
            </div>
            <div className="h-px bg-border" />
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Workspace</span>
              <span className="truncate font-medium text-foreground">{workspaceName.trim()}</span>
            </div>
            <div className="h-px bg-border" />
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Role & focus</span>
              <span className="truncate font-medium text-foreground">
                {selectedRole?.label} · {selectedGoal?.label}
              </span>
            </div>
          </div>

          <label
            htmlFor={termsCheckboxId}
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-hairline bg-card p-4 text-sm leading-relaxed text-muted-foreground"
          >
            <input
              id={termsCheckboxId}
              type="checkbox"
              name="acceptedTerms"
              checked={acceptedTerms}
              onChange={(e) => {
                setAcceptedTerms(e.target.checked)
                if (stepError) setStepError(null)
              }}
              className="mt-0.5 size-4 shrink-0 rounded border-input accent-primary"
            />
            <span>
              I agree to the{' '}
              <a href="#" className="text-foreground underline-offset-4 hover:underline">
                Terms of Service
              </a>{' '}
              and{' '}
              <a href="#" className="text-foreground underline-offset-4 hover:underline">
                Privacy Policy
              </a>
              , and confirm my workspace setup.
            </span>
          </label>
        </div>
      )}

      {displayError && (
        <p role="alert" className="text-center text-sm text-destructive">
          {displayError}
        </p>
      )}

      <div className="flex items-center justify-center gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={() => {
              setStepError(null)
              setStep((prev) => prev - 1)
            }}
            className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-hairline bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </button>
        )}

        {step < TOTAL_STEPS ? (
          <button
            type="button"
            onClick={handleNext}
            className="flex h-10 flex-1 max-w-80 items-center justify-center rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-primary/85"
          >
            Continue
          </button>
        ) : (
          <button
            type="submit"
            disabled={pending || !acceptedTerms}
            className="flex h-10 flex-1 max-w-80 items-center justify-center gap-2 rounded-lg bg-primary text-base font-medium text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60"
          >
            {pending ? (
              'Creating workspace...'
            ) : (
              <>
                <Check className="size-4" aria-hidden="true" />
                Start building with Krushna
              </>
            )}
          </button>
        )}
      </div>
    </form>
  )
}

function PillGroup({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: readonly { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <fieldset className="flex flex-col items-center">
      <legend className="mb-3 w-full text-center text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap justify-center gap-2">
        {options.map((option) => {
          const selected = value === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`flex h-8 items-center rounded-full border px-3 text-sm font-medium transition-colors focus-visible:ring-4 focus-visible:ring-ring/25 ${
                selected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-hairline bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
