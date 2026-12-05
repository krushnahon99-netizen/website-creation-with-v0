import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { getNextStepPath } from '@/lib/phone-step'

export default async function Home() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-up')
  if (!session.user.emailVerified) redirect('/verify-email')
  redirect(await getNextStepPath(session.user.id))
}
