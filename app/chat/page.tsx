import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { hasCompletedOnboarding } from '@/lib/onboarding'
import { ChatSidebar } from '@/components/chat/chat-sidebar'
import { ChatHome } from '@/components/chat/chat-home'

export const metadata = { title: 'Krushna' }

export default async function ChatPage() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')
  if (!session.user.emailVerified) redirect('/verify-email')
  if (!(await hasCompletedOnboarding(session.user.id))) redirect('/onboarding')

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <ChatSidebar name={session.user.name} email={session.user.email} />
      <ChatHome />
    </div>
  )
}
