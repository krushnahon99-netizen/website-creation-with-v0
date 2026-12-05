import { NextResponse } from 'next/server'
import { generateVercelHandle, signFlowToken, verifyFlowToken, verifyStepOtp } from '@/lib/signup-flow'

export async function POST(request: Request) {
  let body: { flowToken?: unknown; phoneNumber?: unknown; code?: unknown }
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
  const normalized = `+${digits}`
  const code = typeof body.code === 'string' ? body.code : ''

  const result = await verifyStepOtp('phone', `${payload.email}:${normalized}`, code)
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  const handle = generateVercelHandle(payload.email)
  const flowToken = signFlowToken({
    email: payload.email,
    emailVerified: true,
    phoneNumber: normalized,
    phoneVerified: true,
    handle,
  })

  return NextResponse.json({
    ok: true,
    handle,
    phoneNumber: normalized,
    flowToken,
  })
}
