import 'server-only'
import { createHash, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { and, desc, eq, gt } from 'drizzle-orm'
import { db } from '@/lib/db'
import { user, verification } from '@/lib/db/schema'

const OTP_TTL_MS = 10 * 60 * 1000
const RESEND_COOLDOWN_MS = 25 * 1000

function otpIdentifier(userId: string) {
  return `email-otp:${userId}`
}

function hashCode(userId: string, code: string) {
  return createHash('sha256').update(`${userId}:${code}`).digest('hex')
}

export async function issueEmailOtp(userId: string, email: string) {
  const identifier = otpIdentifier(userId)

  const existing = await db
    .select({
      id: verification.id,
      createdAt: verification.createdAt,
      expiresAt: verification.expiresAt,
    })
    .from(verification)
    .where(and(eq(verification.identifier, identifier), gt(verification.expiresAt, new Date())))
    .orderBy(desc(verification.createdAt))
    .limit(1)

  if (existing[0]?.createdAt) {
    const elapsed = Date.now() - existing[0].createdAt.getTime()
    if (elapsed < RESEND_COOLDOWN_MS) {
      return {
        cooldownSeconds: Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000),
      }
    }
  }

  const code = String(randomInt(100000, 1000000))
  const value = hashCode(userId, code)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS)

  await db.delete(verification).where(eq(verification.identifier, identifier))
  await db.insert(verification).values({
    id: randomUUID(),
    identifier,
    value,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  })

  let deliveredViaEmail = false
  if (process.env.RESEND_API_KEY) {
    try {
      const from = process.env.RESEND_FROM_EMAIL ?? 'v0 <onboarding@resend.dev>'
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: `${code} is your v0 verification code`,
          text: `Your v0 verification code is ${code}. It expires in 10 minutes.`,
        }),
      })
      deliveredViaEmail = res.ok
    } catch {
      deliveredViaEmail = false
    }
  }

  return {
    cooldownSeconds: 0,
    deliveredViaEmail,
    devCode: process.env.NODE_ENV !== 'production' && !deliveredViaEmail ? code : undefined,
  }
}

export async function verifyEmailOtp(userId: string, rawCode: string) {
  const code = rawCode.replace(/\D/g, '')
  if (code.length !== 6) {
    return { ok: false as const, error: 'Please enter the 6-digit code.' }
  }

  const identifier = otpIdentifier(userId)
  const rows = await db
    .select({
      id: verification.id,
      value: verification.value,
      expiresAt: verification.expiresAt,
    })
    .from(verification)
    .where(eq(verification.identifier, identifier))
    .orderBy(desc(verification.createdAt))
    .limit(1)

  const record = rows[0]
  if (!record || record.expiresAt.getTime() < Date.now()) {
    return { ok: false as const, error: 'That code has expired. Request a new code to continue.' }
  }

  const expected = Buffer.from(record.value, 'hex')
  const actual = Buffer.from(hashCode(userId, code), 'hex')
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false as const, error: 'Invalid verification code. Please check and try again.' }
  }

  await db
    .update(user)
    .set({ emailVerified: true, updatedAt: new Date() })
    .where(eq(user.id, userId))
  await db.delete(verification).where(eq(verification.identifier, identifier))

  return { ok: true as const }
}
