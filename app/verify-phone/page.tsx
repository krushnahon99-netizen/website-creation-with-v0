import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js'
import { getSession } from '@/lib/auth'
import { needsPhoneStep, getNextStepPath } from '@/lib/phone-step'
import { KrushnaLogoBadge } from '@/components/krushna-logo'
import { VerifyPhoneForm } from '@/components/auth/verify-phone-form'
import { SignOutLink } from '@/components/auth/sign-out-link'
import type { CountryOption } from '@/components/auth/phone-input'

export const metadata = { title: 'Verify your phone — Krushna' }

// Built on the server so the client never re-derives names with a different ICU locale table.
function getCountryOptions(): CountryOption[] {
  const names = new Intl.DisplayNames(['en'], { type: 'region' })
  return getCountries()
    .map((code) => ({ code, name: names.of(code) ?? code, dialCode: getCountryCallingCode(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export default async function VerifyPhonePage() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')
  if (!session.user.emailVerified) redirect('/verify-email')
  if (!(await needsPhoneStep(session.user.id))) redirect(await getNextStepPath(session.user.id))

  const countries = getCountryOptions()
  const ipCountry = (await headers()).get('x-vercel-ip-country')?.toUpperCase()
  const defaultCountry: CountryCode = countries.some((c) => c.code === ipCountry)
    ? (ipCountry as CountryCode)
    : 'US'

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col items-center px-6 pt-6 pb-12 sm:pt-9">
        <div className="flex w-full max-w-80 flex-col items-center">
          <Link href="/" aria-label="Krushna home" className="rounded-lg">
            <KrushnaLogoBadge />
          </Link>
          <h1 className="mt-4 text-center text-[32px] leading-10 font-semibold tracking-[-0.96px]">
            Sign up for Krushna
          </h1>
          <p className="mt-2 text-center text-base leading-6">Sign up for Krushna using your email address.</p>

          <div className="mt-6 w-full">
            <VerifyPhoneForm countries={countries} defaultCountry={defaultCountry} />
          </div>

          <div className="mt-8">
            <SignOutLink email={session.user.email} />
          </div>
        </div>
      </main>

      <footer className="flex min-h-16 items-center justify-center px-6 text-center text-sm leading-6 text-muted-foreground">
        <p>
          By proceeding, you agree to creating a Krushna account subject to our{' '}
          <a href="#" className="text-foreground hover:underline">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="#" className="text-foreground hover:underline">
            Privacy Policy
          </a>
          .
        </p>
      </footer>
    </div>
  )
}
