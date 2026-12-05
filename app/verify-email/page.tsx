import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { issueEmailOtp } from '@/lib/email-otp'
import { V0LogoBadge } from '@/components/v0-logo'
import { VerifyEmailForm } from '@/components/auth/verify-email-form'

export const metadata = { title: 'Verify your email — v0' }

export default async function VerifyEmailPage() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-up')

  if (session.user.emailVerified) {
    redirect((await hasCompletedOnboarding(session.user.id)) ? '/chat' : '/onboarding')
  }

  const otpResult = await issueEmailOtp(session.user.id, session.user.email)

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col items-center px-6 pt-0 pb-12 sm:pt-9">
        <div className="flex w-full max-w-80 flex-col items-center">
          <Link href="/" aria-label="v0 home" className="rounded-full">
            <V0LogoBadge className="size-20" />
          </Link>
          <h1 className="mt-4 text-center text-[32px] leading-10 font-semibold tracking-[-0.96px]">
            Verify your email
          </h1>
          <p className="mt-2 text-center text-base leading-6 text-muted-foreground">
            Enter the 6-digit verification code we sent to your inbox.
          </p>

          <div className="mt-6 w-full">
            <VerifyEmailForm
              email={session.user.email}
              initialCode={otpResult.ok ? otpResult.code : undefined}
              initialError={otpResult.ok ? undefined : otpResult.error}
              initialCooldown={otpResult.cooldownSeconds ?? 0}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
