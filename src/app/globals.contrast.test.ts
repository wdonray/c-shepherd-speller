import { readFileSync } from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'

/*
 * Contrast guard for the design tokens (design audit finding 13). The
 * ratios below are computed from the token values in globals.css, so a
 * palette tweak that drops a pair under its WCAG floor fails here instead
 * of shipping. Floors: 4.5:1 for text, 3:1 for field boundaries.
 */

const css = readFileSync(path.resolve(__dirname, 'globals.css'), 'utf8')

function tokensIn(blockStart: string): Record<string, string> {
  const start = css.indexOf(blockStart)
  const block = css.slice(start, css.indexOf('\n}', start))
  const tokens: Record<string, string> = {}
  for (const match of block.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6});/gi)) {
    tokens[match[1]] = match[2]
  }
  return tokens
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function ratio(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

const light = tokensIn(':root {')
const dark = tokensIn('.dark {')
const forceLight = tokensIn('.force-light {')

describe('design token contrast', () => {
  it.each([
    ['light', light],
    ['dark', dark],
    ['force-light', forceLight],
  ])('sun-ink text clears 4.5:1 on sun-soft (%s)', (_name, tokens) => {
    expect(ratio(tokens['--sun-ink'], tokens['--sun-soft'])).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    ['light', light],
    ['dark', dark],
    ['force-light', forceLight],
  ])('coral button text clears 4.5:1 on coral (%s)', (_name, tokens) => {
    expect(ratio(tokens['--on-coral'], tokens['--coral'])).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    ['light', light],
    ['dark', dark],
    ['force-light', forceLight],
  ])('input border clears 3:1 on paper and card (%s)', (_name, tokens) => {
    expect(ratio(tokens['--input-border'], tokens['--paper'])).toBeGreaterThanOrEqual(3)
    expect(ratio(tokens['--input-border'], tokens['--card'])).toBeGreaterThanOrEqual(3)
  })
})
