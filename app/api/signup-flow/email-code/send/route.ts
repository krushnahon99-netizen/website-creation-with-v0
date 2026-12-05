import { NextResponse } from 'next/server'
import { issueStepOtp } from '@/lib/signup-flow'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: Request) {
  let body: { email?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  }

  const result = await issueStepOtp('email', email, email)
  return NextResponse.json({
    ok: true,
    delivered: result.delivered,
    devCode: result.devCode,
  })
}
