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
  if (result.cooldownSeconds > 0) {
    return NextResponse.json(
      {
        error: `Please wait ${result.cooldownSeconds}s before requesting another code.`,
        cooldownSeconds: result.cooldownSeconds,
      },
      { status: 429 },
    )
  }

  return NextResponse.json({
    ok: true,
    deliveredViaEmail: result.deliveredViaEmail,
    ...(result.devCode ? { devCode: result.devCode } : {}),
  })
}
