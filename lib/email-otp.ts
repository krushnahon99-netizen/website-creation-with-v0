import 'server-only'
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { and, eq, lt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { emailOtp, user } from '@/lib/db/schema'
import { sendOtpEmail } from '@/lib/mailer'

const OTP_TTL_MS = 10 * 60 * 1000
export const RESEND_COOLDOWN_SECONDS = 30
const MAX_ATTEMPTS = 5
const MAX_SENDS_PER_WINDOW = 5
const SEND_WINDOW_MS = 60 * 60 * 1000

type IssueResult =
  | { ok: true; cooldownSeconds: number }
  | { ok: false; error: string; cooldownSeconds?: number }

function hashCode(userId: string, code: string) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set')
  return createHmac('sha256', secret).update(`${userId}:${code}`).digest('hex')
}

function secondsUntil(date: Date) {
  return Math.max(0, Math.ceil((date.getTime() - Date.now()) / 1000))
}

async function getRecord(userId: string) {
  const rows = await db.select().from(emailOtp).where(eq(emailOtp.userId, userId)).limit(1)
  return rows[0]
}

/**
 * Sends a new code. With `onlyIfMissing`, an active unexpired code is kept so
 * page reloads don't spam the inbox or invalidate the code already sent.
 */
export async function issueEmailOtp(
  userId: string,
  email: string,
  { onlyIfMissing = false } = {},
): Promise<IssueResult> {
  const existing = await getRecord(userId)
  const now = Date.now()

  if (existing) {
    const cooldownEnds = new Date(existing.lastSentAt.getTime() + RESEND_COOLDOWN_SECONDS * 1000)
    const active = existing.expiresAt.getTime() > now && existing.attempts < MAX_ATTEMPTS

    if (onlyIfMissing && active && existing.email === email) {
      return { ok: true, cooldownSeconds: secondsUntil(cooldownEnds) }
    }
    if (cooldownEnds.getTime() > now) {
      const wait = secondsUntil(cooldownEnds)
      return { ok: false, error: `Please wait ${wait}s before requesting another code.`, cooldownSeconds: wait }
    }

    const windowActive = existing.sendWindowStart.getTime() + SEND_WINDOW_MS > now
    if (windowActive && existing.sendCount >= MAX_SENDS_PER_WINDOW) {
      const wait = secondsUntil(new Date(existing.sendWindowStart.getTime() + SEND_WINDOW_MS))
      return {
        ok: false,
        error: `Too many codes requested. Try again in ${Math.ceil(wait / 60)} min.`,
        cooldownSeconds: wait,
      }
    }
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  const sentAt = new Date(now)
  const windowActive = existing && existing.sendWindowStart.getTime() + SEND_WINDOW_MS > now
  const values = {
    email,
    codeHash: hashCode(userId, code),
    expiresAt: new Date(now + OTP_TTL_MS),
    attempts: 0,
    lastSentAt: sentAt,
    sendCount: windowActive ? existing.sendCount + 1 : 1,
    sendWindowStart: windowActive ? existing.sendWindowStart : sentAt,
  }

  await db
    .insert(emailOtp)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: emailOtp.userId, set: values })

  const delivery = await sendOtpEmail(email, code)

  if (!delivery.ok) {
    // Undo the write so a failed delivery neither burns the user's send quota
    // nor invalidates a code they already received.
    if (existing) {
      const { userId: _userId, ...previous } = existing
      await db.update(emailOtp).set(previous).where(eq(emailOtp.userId, userId))
    } else {
      await db.delete(emailOtp).where(eq(emailOtp.userId, userId))
    }
    return { ok: false, error: delivery.error }
  }

  return { ok: true, cooldownSeconds: RESEND_COOLDOWN_SECONDS }
}

export async function verifyEmailOtp(userId: string, rawCode: string) {
  const code = rawCode.replace(/\D/g, '')
  if (code.length !== 6) {
    return { ok: false as const, error: 'Please enter the 6-digit code.' }
  }

  // Atomically consume an attempt so parallel guesses can't bypass the limit.
  const [record] = await db
    .update(emailOtp)
    .set({ attempts: sql`${emailOtp.attempts} + 1` })
    .where(and(eq(emailOtp.userId, userId), lt(emailOtp.attempts, MAX_ATTEMPTS)))
    .returning()

  if (!record) {
    const existing = await getRecord(userId)
    return {
      ok: false as const,
      error: existing
        ? 'Too many incorrect attempts. Request a new code to continue.'
        : 'No active code. Request a new code to continue.',
    }
  }

  if (record.expiresAt.getTime() < Date.now()) {
    return { ok: false as const, error: 'That code has expired. Request a new code to continue.' }
  }

  const expected = Buffer.from(record.codeHash, 'hex')
  const actual = Buffer.from(hashCode(userId, code), 'hex')
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    const remaining = MAX_ATTEMPTS - record.attempts
    return {
      ok: false as const,
      error:
        remaining > 0
          ? `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`
          : 'Too many incorrect attempts. Request a new code to continue.',
    }
  }

  await db.update(user).set({ emailVerified: true, updatedAt: new Date() }).where(eq(user.id, userId))
  await db.delete(emailOtp).where(eq(emailOtp.userId, userId))

  return { ok: true as const }
}
