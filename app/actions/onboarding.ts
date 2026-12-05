'use server'

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { onboarding } from '@/lib/db/schema'
import { GOALS, ROLES } from '@/lib/onboarding-options'

async function getUserId() {
  const session = await getSession()
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export type OnboardingState = { error: string | null }

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const userId = await getUserId()
  const role = String(formData.get('role') ?? '')
  const goal = String(formData.get('goal') ?? '')

  if (!ROLES.some((r) => r.value === role) || !GOALS.some((g) => g.value === goal)) {
    return { error: 'Please answer both questions to continue.' }
  }

  await db
    .insert(onboarding)
    .values({ userId, role, goal })
    .onConflictDoUpdate({ target: onboarding.userId, set: { role, goal } })

  redirect('/chat')
}
