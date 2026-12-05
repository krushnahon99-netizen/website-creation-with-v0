import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { onboarding, user } from '@/lib/db/schema'
import { verifyFlowToken } from '@/lib/signup-flow'

export async function POST(request: Request) {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { flowToken?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const payload = verifyFlowToken(typeof body.flowToken === 'string' ? body.flowToken : undefined)
  if (!payload || payload.email.toLowerCase() !== session.user.email.toLowerCase()) {
    return NextResponse.json({ error: 'Invalid signup token.' }, { status: 400 })
  }

  const now = new Date()
  const handle = payload.handle ?? session.user.name

  await db
    .update(user)
    .set({
      name: handle,
      emailVerified: true,
      updatedAt: now,
    })
    .where(eq(user.id, session.user.id))

  await db
    .insert(onboarding)
    .values({
      userId: session.user.id,
      plan: 'hobby',
      workspaceName: handle,
      role: 'Developer',
      goal: 'Build web apps with v0',
      phoneNumber: payload.phoneNumber ?? null,
      phoneVerifiedAt: payload.phoneVerified ? now : null,
      handle,
      termsAcceptedAt: now,
    })
    .onConflictDoUpdate({
      target: onboarding.userId,
      set: {
        workspaceName: handle,
        phoneNumber: payload.phoneNumber ?? null,
        phoneVerifiedAt: payload.phoneVerified ? now : null,
        handle,
        termsAcceptedAt: now,
      },
    })

  return NextResponse.json({ ok: true, handle })
}
