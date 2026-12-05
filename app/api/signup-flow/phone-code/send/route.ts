import { NextResponse } from 'next/server'
import { issueStepOtp, verifyFlowToken } from '@/lib/signup-flow'

export async function POST(request: Request) {
  let body: { flowToken?: unknown; phoneNumber?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const payload = verifyFlowToken(typeof body.flowToken === 'string' ? body.flowToken : undefined)
  if (!payload || !payload.emailVerified) {
    return NextResponse.json({ error: 'Your signup session expired. Please start again.' }, { status: 401 })
  }

  const rawPhone = typeof body.phoneNumber === 'string' ? body.phoneNumber.trim() : ''
  const digits = rawPhone.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) {
    return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 })
  }

  const normalized = rawPhone.startsWith('+') ? `+${digits}` : `+${digits}`
  const result = await issueStepOtp('phone', `${payload.email}:${normalized}`)
  return NextResponse.json({
    ok: true,
    phoneNumber: normalized,
    devCode: result.devCode,
  })
}
