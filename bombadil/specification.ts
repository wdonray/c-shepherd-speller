/**
 * Bombadil specification for PatternSpell.
 *
 * Bombadil (https://antithesishq.github.io/bombadil/) is property-based
 * testing for web UIs: it drives Chrome randomly through the app and checks
 * every exported property on every captured state. This module exports the
 * default properties, three PatternSpell invariants, and a filtered,
 * weighted set of the default action generators.
 *
 * The action filter exists because of what the Jan 2027 evaluation found:
 * Privacy/Terms footer links ate 31-48% of all clicks, and random clicking
 * hit "Sign out", truncating authenticated coverage after a few minutes.
 * Those clicks (and clicks that leave the app for external sites) are
 * removed. Note this means `export * from ".../browser/defaults"` must NOT
 * be used here: it re-exports `defaultActions`, which still contains the
 * unfiltered `clicks` generator.
 *
 * Run it via `npm run test:bombadil` (see bombadil/README.md). Never point
 * Bombadil at production: it clicks and types randomly and mutates data.
 */
import { always, eventually, now } from '@antithesishq/bombadil'
import { isAction } from '@antithesishq/bombadil/actions'
import { extract, weighted, type Fingerprint } from '@antithesishq/bombadil/browser'
import {
  clicks,
  hovers,
  inputs,
  navigation,
  scroll,
  viewports,
  waitOnce,
} from '@antithesishq/bombadil/browser/defaults/actions'

export {
  noConsoleErrors,
  noHttpErrorCodes,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from '@antithesishq/bombadil/browser/defaults/properties'

// The global error boundary (src/app/global-error.tsx) never renders.
const errorBoundaryShown = extract((state) =>
  (state.document.body?.textContent ?? '').includes('This page ran into a problem')
)
export const noErrorBoundary = always(() => !errorBoundaryShown.current)

// Every page ends up with a non-empty document title. The `eventually`
// bound makes this transition-tolerant: during a client-side navigation the
// title can be sampled empty for a moment (the evaluation saw exactly that
// on /version and /feedback, which both serve proper titles), but a page
// that is genuinely missing its title stays empty and fails.
const title = extract((state) => state.document.title ?? '')
export const titleNeverEmpty = always(
  now(() => title.current.trim() === '').implies(eventually(() => title.current.trim() !== '').within(5, 'seconds'))
)

// Every pattern chart column has a non-empty header. Named columns carry
// aria-label="Pattern <name>"; a not-yet-named pattern renders
// aria-label="Untitled pattern" (PR #594). Locked columns use
// aria-label="Locked pattern" and are deliberately excluded: their header
// is hidden by design. Editor pattern cards use the same aria-labels but
// have no <h2> (their header is the pattern input itself), so sections
// containing a "Pattern spelling" input are excluded too. Like the title
// invariant this is transition-tolerant: a column sampled
// mid-navigation/mount must settle within 5 seconds, but a persistently
// empty header still fails.
const columnsOk = extract((state) => {
  const sections = state.document.querySelectorAll(
    'section[aria-label^="Pattern "], section[aria-label="Untitled pattern"]'
  )
  for (const section of sections) {
    if (section.querySelector('input[aria-label="Pattern spelling"]')) continue
    const label = section.getAttribute('aria-label') ?? ''
    if (label.startsWith('Pattern ') && label.slice('Pattern '.length).trim() === '') {
      return false
    }
    const header = section.querySelector('h2')
    if (!header || (header.textContent ?? '').trim() === '') return false
  }
  return true
})
export const patternColumnsHaveHeaders = always(
  now(() => !columnsOk.current).implies(eventually(() => columnsOk.current).within(5, 'seconds'))
)

// Clicks Bombadil must not make: Sign out (ends the authenticated session
// the run depends on), Leave without saving on the editor's unsaved-changes
// dialog (confirming a back-button leave steps two history entries back,
// which can land on about:blank past the start of the run's history and
// end the run with "no actions available"; the dialog itself is still
// exercised via Keep editing), the Privacy Policy/Terms of Service footer
// links (static pages that otherwise soak up a third to a half of all
// clicks), and links that leave the app for external sites.
const blockedNames = /^(sign out|confirm sign out|leave without saving|privacy policy|terms of service)$/i
const blockedPaths = /(^|\/)(privacy|terms|auth\/signout)([?#]|$)/

function isBlockedClick(fingerprint: Fingerprint): boolean {
  const name = (fingerprint.accessibleName ?? fingerprint.textContent ?? '').trim()
  if (blockedNames.test(name)) return true
  const href = fingerprint.href
  if (href) {
    if (blockedPaths.test(href)) return true
    if (/^https?:\/\//.test(href) && !/^https?:\/\/(localhost|127\.0\.0\.1)([:/]|$)/.test(href)) {
      return true
    }
  }
  return false
}

const safeClicks = clicks.filter(
  (action) =>
    !(
      (isAction(action, 'Click') && isBlockedClick(action.Click.fingerprint)) ||
      (isAction(action, 'DoubleClick') && isBlockedClick(action.DoubleClick.fingerprint))
    )
)

// Weights mirror Bombadil's defaults (clicks/inputs 100, scroll 50,
// navigation 10, wait 1), with hovers and viewport resizing added at
// modest weights for menu and responsive-layout coverage.
export const patternSpellActions = weighted([
  [100, safeClicks],
  [100, inputs],
  [50, scroll],
  [25, hovers],
  [10, viewports],
  [10, navigation],
  [1, waitOnce],
])
