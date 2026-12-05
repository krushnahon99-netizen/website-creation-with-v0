import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { AuthShell } from '@/components/auth/auth-shell'
import { AuthForm } from '@/components/auth/auth-form'

export const metadata = { title: 'Log in to v0' }

export default async function SignInPage() {
  const session = await getSession()
  if (session?.user) redirect('/chat')

  return (
    <AuthShell
      title="Log in to v0"
      subtitle="Log in to v0 using your email address."
      switchPrompt="Don't have an account?"
      switchLabel="Sign Up"
      switchHref="/sign-up"
    >
      <AuthForm mode="sign-in" />
    </AuthShell>
  )
}
