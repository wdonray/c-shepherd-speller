import Link from 'next/link'
import { BuyMeACoffeeButton } from './BuyMeACoffeeButton'
import { PatternMark } from './PatternMark'

const LINK_CLASS =
  'rounded text-[15px] text-muted-foreground underline-offset-2 outline-none transition-colors hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/60'

/**
 * The one site footer, shared by the landing page, the public word-list
 * pages, and the signed-in app (design audit finding 24). Same links and
 * same labels everywhere: Privacy Policy and Terms of Service, never the
 * short forms.
 */
export function Footer() {
  return (
    <footer className="w-full border-t-2 border-line bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-6 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="flex items-center gap-2">
          <PatternMark />
          <p className="text-[15px] text-muted-foreground">PatternSpell. Made for elementary classrooms.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-4">
          <a href="https://www.donray.dev/" target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
            donray.dev
          </a>
          <a
            href="https://www.linkedin.com/in/donrayxwilliams/"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            LinkedIn
          </a>
          <Link href="/privacy" className={LINK_CLASS}>
            Privacy Policy
          </Link>
          <Link href="/terms" className={LINK_CLASS}>
            Terms of Service
          </Link>
          <BuyMeACoffeeButton />
        </nav>
      </div>
    </footer>
  )
}
