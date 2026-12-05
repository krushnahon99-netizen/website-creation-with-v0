import { NextResponse } from 'next/server'
import { signFlowToken, verifyStepOtp } from '@/lib/signup-flow'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  let body: { email?: unknown; code?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const code = typeof body.code === 'string' ? body.code : ''
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 })
  }

  const result = await verifyStepOtp('email', email, code)
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  const flowToken = signFlowToken({ email, emailVerified: true })
  return NextResponse.json({ ok: true, flowToken })
}
