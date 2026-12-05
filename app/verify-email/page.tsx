import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { V0LogoBadge } from '@/components/v0-logo'
import { VerifyEmailForm } from '@/components/auth/verify-email-form'

export const metadata = { title: 'Verify your email — v0' }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; mode?: string }>
}) {
  const session = await getSession()
  if (session?.user) {
    redirect((await hasCompletedOnboarding(session.user.id)) ? '/chat' : '/onboarding')
  }

  const params = await searchParams
  const email = params.email?.trim() ?? ''
  const mode = params.mode === 'sign-in' ? 'sign-in' : 'sign-up'

  if (!EMAIL_PATTERN.test(email)) {
    redirect(mode === 'sign-in' ? '/sign-in' : '/sign-up')
  }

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
            <VerifyEmailForm email={email} mode={mode} initialCooldown={30} />
          </div>
        </div>
      </main>
    </div>
  )
}
