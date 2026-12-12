import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { AuthShell } from '@/components/auth/auth-shell'
import { AuthForm } from '@/components/auth/auth-form'

export default async function SignUpPage() {
  const session = await getSession()
  if (session?.user) redirect('/chat')

  return (
    <AuthShell
      title="Sign up for Krushna"
      subtitle="Sign up for Krushna using your email address."
      switchPrompt="Already have an account?"
      switchLabel="Sign In"
      switchHref="/sign-in"
    >
      <AuthForm mode="sign-up" />
    </AuthShell>
  )
}
