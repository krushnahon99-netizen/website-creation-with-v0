import Link from 'next/link'
import { KrushnaLogoBadge } from '@/components/krushna-logo'

type AuthShellProps = {
  title: string
  subtitle: string
  switchPrompt: string
  switchLabel: string
  switchHref: string
  children: React.ReactNode
}

export function AuthShell({
  title,
  subtitle,
  switchPrompt,
  switchLabel,
  switchHref,
  children,
}: AuthShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col items-center px-6 pt-6 pb-12 sm:pt-9">
        <div className="flex w-full max-w-80 flex-col items-center">
          <Link href="/" aria-label="Krushna home" className="rounded-lg">
            <KrushnaLogoBadge />
          </Link>
          <h1 className="mt-4 text-center text-[32px] leading-10 font-semibold tracking-[-0.96px]">
            {title}
          </h1>
          <p className="mt-2 text-center text-base leading-6">{subtitle}</p>

          <div className="mt-6 w-full">{children}</div>

          <p className="mt-6 text-center text-base leading-6">
            {switchPrompt}{' '}
            <Link href={switchHref} className="text-link hover:underline">
              {switchLabel}
            </Link>
          </p>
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
