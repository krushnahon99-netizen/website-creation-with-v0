import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { SignupFlow } from '@/components/auth/signup-flow'

export const metadata = { title: 'Sign up for v0' }

export default async function SignUpPage() {
  const session = await getSession()
  if (session?.user) redirect('/chat')

  return <SignupFlow />
}
