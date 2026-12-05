import { FolderClosed, LayoutGrid, Plus, Search, Users } from 'lucide-react'
import { V0Logo } from '@/components/v0-logo'
import { SignOutButton } from './sign-out-button'

const nav = [
  { label: 'Search', Icon: Search },
  { label: 'Projects', Icon: FolderClosed },
  { label: 'Templates', Icon: LayoutGrid },
  { label: 'Community', Icon: Users },
]

export function ChatSidebar({ name, email }: { name: string; email: string }) {
  const displayName = name?.trim() && !name.includes('@') ? name.trim() : email.split('@')[0] || email
  const initial = displayName.charAt(0).toUpperCase() || '?'

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
      <div className="flex h-14 items-center px-4">
        <a href="/chat" aria-label="v0 home" className="rounded-sm">
          <V0Logo className="h-[18px] w-auto" />
        </a>
      </div>

      <nav aria-label="Main" className="flex flex-col gap-0.5 px-2">
        <a
          href="/chat"
          className="flex h-8 items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-accent"
        >
          <Plus className="size-4" aria-hidden="true" />
          New Chat
        </a>
        {nav.map(({ label, Icon }) => (
          <button
            key={label}
            type="button"
            className="flex h-8 items-center gap-2 rounded-md px-2 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-6 flex flex-col gap-1 px-4">
        <p className="text-xs font-medium text-subtle">Recent Chats</p>
        <p className="text-sm leading-relaxed text-muted-foreground">No chats yet.</p>
      </div>

      <div className="mt-auto flex items-center gap-2 border-t border-border p-2">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground"
        >
          {initial}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{displayName}</span>
          <span className="truncate text-xs text-muted-foreground">{email}</span>
        </div>
        <SignOutButton />
      </div>
    </aside>
  )
}
