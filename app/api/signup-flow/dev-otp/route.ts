import { NextResponse } from 'next/server'
import { getDevOtp } from '@/lib/dev-otp-store'

export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ devCode: undefined })
  }

  let body: { email?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ devCode: undefined })
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  return NextResponse.json({ devCode: email ? getDevOtp(email) : undefined })
}
