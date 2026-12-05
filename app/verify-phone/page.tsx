import { redirect } from 'next/navigation'
import { getCountries, getCountryCallingCode } from 'libphonenumber-js/mobile'
import { getSession } from '@/lib/auth'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { AuthShell } from '@/components/auth/auth-shell'
import { VerifyPhoneForm } from '@/components/auth/verify-phone-form'
import type { CountryOption } from '@/components/auth/phone-input'

export const metadata = { title: 'Verify your phone — v0' }

function getCountryOptions(): CountryOption[] {
  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  return getCountries()
    .map((code) => ({ code, name: names.of(code) ?? code, dial: getCountryCallingCode(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export default async function VerifyPhonePage() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-up')
  if (!session.user.emailVerified) redirect('/verify-email')

  const onboarded = await hasCompletedOnboarding(session.user.id)
  if (onboarded) redirect('/chat')
  if (session.user.phoneNumberVerified) redirect('/onboarding')

  return (
    <AuthShell title="Sign up for v0" subtitle="Sign up for v0 using your Vercel account.">
      <VerifyPhoneForm countries={getCountryOptions()} />
    </AuthShell>
  )
}
