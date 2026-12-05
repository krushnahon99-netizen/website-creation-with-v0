import 'server-only'
import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { verification } from '@/lib/db/schema'

const OTP_TTL_MS = 10 * 60 * 1000
const FLOW_TTL_MS = 20 * 60 * 1000

export type SignupFlowPayload = {
  email: string
  emailVerified: boolean
  phoneNumber?: string
  phoneVerified?: boolean
  handle?: string
  exp: number
}

function getSecret() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set')
  return secret
}

export function signFlowToken(payload: Omit<SignupFlowPayload, 'exp'>): string {
  const full: SignupFlowPayload = {
    ...payload,
    exp: Date.now() + FLOW_TTL_MS,
  }
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url')
  const sig = createHmac('sha256', getSecret()).update(encoded).digest('base64url')
  return `${encoded}.${sig}`
}

export function verifyFlowToken(token: string | undefined): SignupFlowPayload | null {
  if (!token || typeof token !== 'string') return null
  const [encoded, sig] = token.split('.')
  if (!encoded || !sig) return null
  const expected = createHmac('sha256', getSecret()).update(encoded).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignupFlowPayload
    if (!parsed.email || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function stepIdentifier(kind: 'email' | 'phone', key: string) {
  return `signup-${kind}:${key.toLowerCase()}`
}

function hashStepCode(identifier: string, code: string) {
  return createHash('sha256').update(`${identifier}:${code}`).digest('hex')
}

export async function issueStepOtp(kind: 'email' | 'phone', key: string, deliveryEmail?: string) {
  const identifier = stepIdentifier(kind, key)
  const code = String(randomInt(100000, 1000000))
  const value = hashStepCode(identifier, code)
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

  let delivered = false
  if (kind === 'email' && deliveryEmail && process.env.RESEND_API_KEY) {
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
          to: [deliveryEmail],
          subject: `${code} is your Vercel verification code`,
          text: `Your Vercel verification code for v0 is ${code}. It expires in 10 minutes.`,
        }),
      })
      delivered = res.ok
    } catch {
      delivered = false
    }
  }

  return {
    delivered,
    devCode: process.env.NODE_ENV !== 'production' && !delivered ? code : undefined,
  }
}

export async function verifyStepOtp(kind: 'email' | 'phone', key: string, rawCode: string) {
  const code = rawCode.replace(/\D/g, '')
  if (code.length !== 6) {
    return { ok: false as const, error: 'Please enter the 6-digit code.' }
  }

  const identifier = stepIdentifier(kind, key)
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
    return { ok: false as const, error: 'That code has expired. Request a new code.' }
  }

  const expected = Buffer.from(record.value, 'hex')
  const actual = Buffer.from(hashStepCode(identifier, code), 'hex')
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return { ok: false as const, error: 'Invalid code. Please check and try again.' }
  }

  await db.delete(verification).where(eq(verification.identifier, identifier))
  return { ok: true as const }
}

export function generateVercelHandle(email: string): string {
  const local = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 14) || 'user'
  const suffix = String(randomInt(1000, 10000))
  return `${local}-${suffix}`
}
