import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { hasCompletedOnboarding } from '@/lib/onboarding'

export async function needsPhoneStep(userId: string) {
  const [row] = await db
    .select({ verified: user.phoneNumberVerified, skippedAt: user.phoneStepSkippedAt })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  return Boolean(row) && !row.verified && !row.skippedAt
}

export async function getNextStepPath(userId: string) {
  if (await hasCompletedOnboarding(userId)) return '/chat'
  if (await needsPhoneStep(userId)) return '/verify-phone'
  return '/onboarding'
}
