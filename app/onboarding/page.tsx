import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { needsPhoneStep } from '@/lib/phone-step'
import { KrushnaLogoBadge } from '@/components/krushna-logo'
import { OnboardingForm } from '@/components/onboarding/onboarding-form'
import { SignOutLink } from '@/components/auth/sign-out-link'

export const metadata = { title: 'Welcome to Krushna' }

export default async function OnboardingPage() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')
  if (!session.user.emailVerified) redirect('/verify-email')
  if (await hasCompletedOnboarding(session.user.id)) redirect('/chat')
  if (await needsPhoneStep(session.user.id)) redirect('/verify-phone')

  const rawName = session.user.name?.trim()
  const firstName =
    rawName && !rawName.includes('@')
      ? rawName.split(' ')[0]
      : session.user.email.split('@')[0] || 'there'

  return (
    <main className="flex min-h-svh flex-col items-center bg-background px-6 pt-6 pb-12 sm:pt-9 text-foreground">
      <div className="flex w-full max-w-[480px] flex-col items-center">
        <KrushnaLogoBadge />
        <h1 className="mt-4 text-center text-[32px] leading-10 font-semibold tracking-[-0.96px]">
          Welcome, {firstName}
        </h1>
        <p className="mt-2 text-center text-base leading-6 text-muted-foreground">
          Set up your workspace and personalize Krushna in a few quick steps.
        </p>
        <div className="mt-8 w-full">
          <OnboardingForm defaultWorkspaceName={`${firstName}'s Projects`} />
        </div>
        <div className="mt-8">
          <SignOutLink email={session.user.email} />
        </div>
      </div>
    </main>
  )
}
