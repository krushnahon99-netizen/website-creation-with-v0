import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { hasCompletedOnboarding } from '@/lib/onboarding'

export default async function Home() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-up')
  if (!session.user.emailVerified) redirect('/verify-email')
  if (await hasCompletedOnboarding(session.user.id)) redirect('/chat')
  redirect(session.user.phoneNumberVerified ? '/onboarding' : '/verify-phone')
}
