'use client'

import { useState } from 'react'
import {
  ArrowUp,
  Box,
  Calculator,
  ChevronDown,
  Gamepad2,
  ImageIcon,
  Mail,
  Mic,
  Paperclip,
  RefreshCw,
} from 'lucide-react'
import { V0Logo } from '@/components/v0-logo'
import { SignOutButton } from './sign-out-button'

const suggestions = [
  { label: 'Contact Form', Icon: Mail, prompt: 'Build a contact form with validation' },
  { label: 'Image Editor', Icon: ImageIcon, prompt: 'Build a simple browser image editor' },
  { label: 'Mini Game', Icon: Gamepad2, prompt: 'Build a small browser mini game' },
  { label: 'Finance Calculator', Icon: Calculator, prompt: 'Build a loan and savings calculator' },
]

export function ChatHome() {
  const [prompt, setPrompt] = useState('')

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-14 items-center justify-between px-4 md:hidden">
        <V0Logo className="h-[18px] w-auto" />
        <SignOutButton />
      </header>

      <section className="flex flex-1 flex-col items-center px-6 pt-24 md:pt-36">
        <h1 className="text-balance text-center text-[32px] leading-10 font-semibold tracking-[-1.28px]">
          What do you want to create?
        </h1>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="mt-4 flex w-full max-w-[690px] flex-col rounded-xl border border-input bg-card px-3 pt-3 pb-3 transition-shadow focus-within:ring-4 focus-within:ring-[#e5e5e5]"
        >
          <label htmlFor="prompt" className="sr-only">
            Ask v0 to build
          </label>
          <textarea
            id="prompt"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask v0 to build..."
            className="min-h-[54px] w-full resize-none bg-transparent px-1 text-sm leading-5 text-foreground placeholder:text-[#8f8f8f] outline-none"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Attach file"
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"
              >
                <Paperclip className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="flex h-7 items-center gap-1.5 rounded-md px-1.5 text-[13px] font-medium text-muted-foreground hover:bg-secondary"
              >
                <Box className="size-4" aria-hidden="true" />
                v0 Max
                <ChevronDown className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Voice input"
                className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"
              >
                <Mic className="size-4" aria-hidden="true" />
              </button>
              <button
                type="submit"
                aria-label="Send message"
                disabled={!prompt.trim()}
                className="flex size-7 items-center justify-center rounded-md border border-black/[0.08] bg-primary text-primary-foreground transition-colors disabled:bg-secondary disabled:text-[#c9c9c9]"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        <ul className="mt-4 flex max-w-[690px] flex-wrap justify-center gap-2">
          {suggestions.map(({ label, Icon, prompt: text }) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => setPrompt(text)}
                className="flex h-8 items-center gap-2 rounded-full border border-black/[0.08] bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-label="More suggestions"
              className="flex size-8 items-center justify-center rounded-full border border-black/[0.08] bg-card text-muted-foreground hover:bg-secondary"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </section>
    </main>
  )
}
