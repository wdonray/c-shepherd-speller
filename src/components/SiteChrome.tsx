'use client'

import { Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Header } from './Header'
import { Footer } from './Footer'

/**
 * Reserved header height: the header bar is h-[72px] plus its 2px bottom
 * border. The slot is always rendered at this height (even while Header
 * returns null before the session loads) so the header popping in never
 * shifts the page (issue #341).
 */
const HEADER_SLOT_CLASS = 'min-h-[74px]'

/**
 * Site chrome wrapper. Present mode (/display with a list selected) is
 * chrome-free for projector use, list print routes are chrome-free for a
 * clean poster with no site header or footer, and the landing page and
 * public SEO word-list pages render their own public header and footer;
 * everywhere else gets the app header
 * and footer. The worksheets print route is the exception among print
 * routes: its first step (filling in missing sentences) is interactive
 * screen UI, so it keeps the header and footer on screen and hides them
 * only in print CSS (issue #436). The list picker at /display keeps the
 * site header: present mode only begins when the teacher picks a list.
 *
 * Only the /display route needs useSearchParams (to detect present mode),
 * so only it pays for a Suspense boundary. Every other route renders its
 * chrome (or lack of it) synchronously with the header slot reserved, which
 * keeps layout shift at zero. The /display fallback reserves the header
 * space because the picker is the common cold-load case; a cold load
 * straight into present mode may still shift 74px once.
 */
function HeaderSlot() {
  return (
    <div className={HEADER_SLOT_CLASS}>
      <Header />
    </div>
  )
}

function DisplayChrome({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams()
  const isPresentMode = searchParams.get('list') !== null

  if (isPresentMode) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-dvh outline-none">
        {children}
      </main>
    )
  }

  return (
    <>
      <HeaderSlot />
      <main id="main-content" tabIndex={-1} className="min-h-dvh outline-none">
        {children}
      </main>
      <Footer />
    </>
  )
}

function ChromeContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  // The landing page and the public SEO word-list pages render their own
  // public header and footer; the app header only makes sense signed in.
  if (pathname === '/' || pathname?.startsWith('/word-lists/')) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-dvh outline-none">
        {children}
      </main>
    )
  }

  // List print routes render a clean poster with no site header or footer.
  if (pathname?.endsWith('/print') && !pathname.endsWith('/worksheets/print')) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-dvh outline-none">
        {children}
      </main>
    )
  }

  // The worksheets print route keeps the header and footer on screen: its
  // first step (filling in missing sentences) is interactive screen UI, not
  // the print job (issue #436). They hide in print CSS so the job itself
  // still prints clean, exactly as before.
  if (pathname?.endsWith('/worksheets/print')) {
    return (
      <>
        <div className={`${HEADER_SLOT_CLASS} print:hidden`}>
          <Header />
        </div>
        <main id="main-content" tabIndex={-1} className="min-h-dvh outline-none">
          {children}
        </main>
        <div className="print:hidden">
          <Footer />
        </div>
      </>
    )
  }

  if (pathname === '/display') {
    return (
      <Suspense
        fallback={
          <>
            <div className={`${HEADER_SLOT_CLASS} border-b-2 border-line bg-card`} aria-hidden="true" />
            <main id="main-content" tabIndex={-1} className="min-h-dvh outline-none">
              {children}
            </main>
          </>
        }
      >
        <DisplayChrome>{children}</DisplayChrome>
      </Suspense>
    )
  }

  return (
    <>
      <HeaderSlot />
      <main id="main-content" tabIndex={-1} className="min-h-dvh outline-none">
        {children}
      </main>
      <Footer />
    </>
  )
}

/**
 * Skip-to-content link (design audit finding 25): the first focusable
 * element on every page, invisible until keyboard focus lands on it, so
 * keyboard and screen-reader users can jump past the header straight to
 * the main landmark. SiteChrome owns the single <main id="main-content">
 * for app, landing, auth, and print routes alike, so the target always
 * exists. Hidden in print so it never reaches paper.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only print:hidden focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:border-2 focus:border-line focus:bg-card focus:px-4 focus:py-2 focus:text-[15px] focus:font-bold focus:text-ink focus:outline-none focus:ring-[3px] focus:ring-ring/60"
      >
        Skip to content
      </a>
      <ChromeContent>{children}</ChromeContent>
    </>
  )
}
