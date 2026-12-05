'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

export function SignOutLink({ email }: { email: string }) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleSignOut() {
    setPending(true)
    await authClient.signOut()
    router.push('/sign-in')
    router.refresh()
  }

  return (
    <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-center text-sm text-muted-foreground">
      <span>
        Signed in as <span className="break-all text-foreground">{email}</span>.
      </span>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={pending}
        className="font-medium text-link hover:underline disabled:opacity-60"
      >
        {pending ? 'Signing out...' : 'Not you? Sign out'}
      </button>
    </p>
  )
}
