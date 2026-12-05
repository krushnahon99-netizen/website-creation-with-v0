'use server'

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { onboarding } from '@/lib/db/schema'
import { EXPERIENCE_LEVELS, GOALS, PLANS, ROLES } from '@/lib/onboarding-options'

async function getVerifiedUserId() {
  const session = await getSession()
  if (!session?.user) throw new Error('Unauthorized')
  if (!session.user.emailVerified) redirect('/verify-email')
  return session.user.id
}

export type OnboardingState = { error: string | null }

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const userId = await getVerifiedUserId()
  const plan = String(formData.get('plan') ?? 'hobby')
  const workspaceName = String(formData.get('workspaceName') ?? '').trim().slice(0, 80)
  const role = String(formData.get('role') ?? '')
  const goal = String(formData.get('goal') ?? '')
  const experience = String(formData.get('experience') ?? '')
  const acceptedTerms = formData.get('acceptedTerms') === 'on'

  if (!PLANS.some((p) => p.value === plan)) {
    return { error: 'Please choose a plan to continue.' }
  }
  if (!workspaceName) {
    return { error: 'Please enter a workspace or team name.' }
  }
  if (!ROLES.some((r) => r.value === role) || !GOALS.some((g) => g.value === goal)) {
    return { error: 'Please answer your role and first project goal.' }
  }
  if (!EXPERIENCE_LEVELS.some((e) => e.value === experience)) {
    return { error: 'Please select your familiarity with AI tools.' }
  }
  if (!acceptedTerms) {
    return { error: 'Please accept the Terms of Service and Privacy Policy to continue.' }
  }

  const now = new Date()

  await db
    .insert(onboarding)
    .values({
      userId,
      plan,
      workspaceName,
      role,
      goal,
      experience,
      termsAcceptedAt: now,
    })
    .onConflictDoUpdate({
      target: onboarding.userId,
      set: {
        plan,
        workspaceName,
        role,
        goal,
        experience,
        termsAcceptedAt: now,
      },
    })

  redirect('/chat')
}
