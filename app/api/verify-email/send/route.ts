import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { issueEmailOtp } from '@/lib/email-otp'

export async function POST() {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (session.user.emailVerified) {
    return NextResponse.json({ alreadyVerified: true })
  }

  const result = await issueEmailOtp(session.user.id, session.user.email)
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, cooldownSeconds: result.cooldownSeconds },
      { status: result.cooldownSeconds ? 429 : 503 },
    )
  }

  return NextResponse.json({
    ok: true,
    cooldownSeconds: result.cooldownSeconds,
    deliveredViaEmail: result.deliveredViaEmail,
    ...(result.code ? { code: result.code } : {}),
  })
}
