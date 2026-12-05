import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { onboarding } from '@/lib/db/schema'

export async function hasCompletedOnboarding(userId: string) {
  const rows = await db
    .select({ userId: onboarding.userId })
    .from(onboarding)
    .where(eq(onboarding.userId, userId))
    .limit(1)
  return rows.length > 0
}
