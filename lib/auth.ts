import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware, getSessionFromCtx } from 'better-auth/api'
import { emailOTP, phoneNumber } from 'better-auth/plugins'
import { isValidPhoneNumber } from 'libphonenumber-js/mobile'
import { headers } from 'next/headers'
import { pool } from '@/lib/db'
import { checkEmailDelivery, sendOtpEmail } from '@/lib/mailer'
import { checkSmsDelivery, sendOtpSms } from '@/lib/sms'

// Phone numbers are only attached to an already signed-in, email-verified
// account. Every other phone route (phone sign-in, password reset) stays off so
// anonymous visitors can't trigger paid SMS sends.
const PHONE_ROUTES_IN_USE = new Set(['/phone-number/send-otp', '/phone-number/verify'])

export const auth = betterAuth({
  database: pool,
  rateLimit: {
    enabled: true,
    customRules: {
      '/phone-number/send-otp': { window: 60, max: 3 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === '/email-otp/send-verification-otp') {
        const delivery = await checkEmailDelivery()
        if (!delivery.ok) {
          throw new APIError('SERVICE_UNAVAILABLE', { message: delivery.error })
        }
        return
      }

      const isPhoneRoute = ctx.path.startsWith('/phone-number') || ctx.path === '/sign-in/phone-number'
      if (!isPhoneRoute) return
      if (!PHONE_ROUTES_IN_USE.has(ctx.path)) {
        throw new APIError('NOT_FOUND')
      }

      const session = await getSessionFromCtx(ctx)
      if (!session?.user.emailVerified) {
        throw new APIError('UNAUTHORIZED', { message: 'Please verify your email first.' })
      }

      if (ctx.path === '/phone-number/verify' && ctx.body?.updatePhoneNumber !== true) {
        throw new APIError('BAD_REQUEST')
      }

      if (ctx.path === '/phone-number/send-otp') {
        const delivery = checkSmsDelivery()
        if (!delivery.ok) {
          throw new APIError('SERVICE_UNAVAILABLE', { message: delivery.error })
        }
        const { rows } = await pool.query('select 1 from "user" where "phoneNumber" = $1 and id <> $2 limit 1', [
          ctx.body?.phoneNumber,
          session.user.id,
        ])
        if (rows.length > 0) {
          throw new APIError('BAD_REQUEST', { message: 'This phone number is already in use.' })
        }
      }
    }),
  },
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      sendVerificationOTP: async ({ email, otp }) => {
        const result = await sendOtpEmail(email, otp)
        if (!result.ok) {
          throw new APIError('SERVICE_UNAVAILABLE', { message: result.error })
        }
      },
    }),
    phoneNumber({
      otpLength: 4,
      expiresIn: 300,
      allowedAttempts: 5,
      phoneNumberValidator: (value) => isValidPhoneNumber(value),
      sendOTP: async ({ phoneNumber: to, code }) => {
        const result = await sendOtpSms(to, code)
        if (!result.ok) {
          throw new APIError('SERVICE_UNAVAILABLE', { message: result.error })
        }
      },
    }),
  ],
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          // v0 preview URLs change whenever the workspace is recreated.
          'https://*.v0.build',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          'https://website-creation-with-v0-hazel.vercel.app',
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // Required by the cross-site v0 preview iframe. Without these
          // attributes, login succeeds but the next request appears signed out.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})

export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}
