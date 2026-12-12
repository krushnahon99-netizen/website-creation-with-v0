'use server'

import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { parsePhoneNumberFromString } from 'libphonenumber-js/max'
import { getSession } from '@/lib/auth'
import { db } from '@/lib/db'
import { user, verification } from '@/lib/db/schema'
import { isSmsConfigured, sendSms } from '@/lib/sms'

const CODE_LENGTH = 4
const CODE_TTL_MS = 5 * 60 * 1000
const RESEND_WINDOW_MS = 60 * 1000
const MAX_ATTEMPTS = 5

type PendingCode = { phone: string; hash: string; attempts: number }

export type PhoneActionResult = { ok: true } | { ok: false; error: string }

async function requireVerifiedUserId() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')
  if (!session.user.emailVerified) redirect('/verify-email')
  return session.user.id
}

const identifierFor = (userId: string) => `phone-otp:${userId}`

function hashCode(userId: string, code: string) {
  return createHmac('sha256', process.env.BETTER_AUTH_SECRET ?? '')
    .update(`${userId}:${code}`)
    .digest('hex')
}

function isUniqueViolation(error: unknown) {
  const err = error as { code?: string; cause?: { code?: string } }
  return err?.code === '23505' || err?.cause?.code === '23505'
}

export async function sendPhoneCode(rawPhone: string): Promise<PhoneActionResult> {
  const userId = await requireVerifiedUserId()

  const phone = parsePhoneNumberFromString(String(rawPhone ?? ''))
  if (!phone?.isValid()) {
    return { ok: false, error: 'Enter a valid phone number.' }
  }

  if (!isSmsConfigured()) {
    return {
      ok: false,
      error: "Text messages aren't set up yet. Skip for now and add your number later.",
    }
  }

  const [taken] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.phoneNumber, phone.number))
    .limit(1)
  if (taken && taken.id !== userId) {
    return { ok: false, error: 'This phone number is already linked to another account.' }
  }

  const identifier = identifierFor(userId)
  const [existing] = await db
    .select({ createdAt: verification.createdAt })
    .from(verification)
    .where(eq(verification.identifier, identifier))
    .limit(1)
  if (existing?.createdAt && Date.now() - existing.createdAt.getTime() < RESEND_WINDOW_MS) {
    return { ok: false, error: 'Too many requests - try again in 1 minute.' }
  }

  const code = String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, '0')
  const pending: PendingCode = { phone: phone.number, hash: hashCode(userId, code), attempts: 0 }

  await db.delete(verification).where(eq(verification.identifier, identifier))
  await db.insert(verification).values({
    id: randomUUID(),
    identifier,
    value: JSON.stringify(pending),
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  })

  const sent = await sendSms(phone.number, `Your Krushna verification code is ${code}`)
  if (!sent.ok) {
    await db.delete(verification).where(eq(verification.identifier, identifier))
    return sent
  }
  return { ok: true }
}

export async function verifyPhoneCode(rawCode: string): Promise<PhoneActionResult> {
  const userId = await requireVerifiedUserId()
  const code = String(rawCode ?? '').replace(/\D/g, '')
  if (code.length !== CODE_LENGTH) {
    return { ok: false, error: `Enter the ${CODE_LENGTH}-digit code.` }
  }

  const identifier = identifierFor(userId)
  const [row] = await db
    .select()
    .from(verification)
    .where(eq(verification.identifier, identifier))
    .limit(1)
  if (!row || row.expiresAt.getTime() < Date.now()) {
    return { ok: false, error: 'This code has expired. Go back and request a new one.' }
  }

  const pending = JSON.parse(row.value) as PendingCode
  if (pending.attempts >= MAX_ATTEMPTS) {
    return { ok: false, error: 'Too many attempts. Go back and request a new code.' }
  }

  const expected = Buffer.from(pending.hash, 'hex')
  const actual = Buffer.from(hashCode(userId, code), 'hex')
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    await db
      .update(verification)
      .set({ value: JSON.stringify({ ...pending, attempts: pending.attempts + 1 }) })
      .where(eq(verification.id, row.id))
    return { ok: false, error: 'Failed to verify code. Try again.' }
  }

  try {
    await db
      .update(user)
      .set({ phoneNumber: pending.phone, phoneNumberVerified: true, updatedAt: new Date() })
      .where(eq(user.id, userId))
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: 'This phone number is already linked to another account.' }
    }
    throw error
  }

  await db.delete(verification).where(eq(verification.id, row.id))
  return { ok: true }
}

export async function skipPhoneStep() {
  const userId = await requireVerifiedUserId()
  await db
    .update(user)
    .set({ phoneStepSkippedAt: new Date(), updatedAt: new Date() })
    .where(eq(user.id, userId))
  redirect('/onboarding')
}
