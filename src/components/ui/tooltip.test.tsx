import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { IconTooltip, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip'

const renderOpenTooltip = (contentClassName?: string) => {
  render(
    <TooltipProvider>
      <Tooltip open>
        <TooltipTrigger>Hover me</TooltipTrigger>
        <TooltipContent className={contentClassName}>Save this list</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
  return screen.getByText('Save this list')
}

// Bg-ink flips with the theme (dark brown in light mode, cream in dark mode),
// so the tooltip text must use the inverse theme token, never hardcoded white.
const assertReadableOnInk = (content: HTMLElement) => {
  expect(content).toHaveClass('bg-ink')
  expect(content).toHaveClass('text-background')
  expect(content.className).not.toMatch(/(?:^|\s)text-white(?:\s|$)/)
}

describe('TooltipContent', () => {
  it('uses theme-aware colors so it stays readable in light and dark mode', () => {
    assertReadableOnInk(renderOpenTooltip())
  })

  it('keeps the theme-aware colors inside a dark theme container', () => {
    const tooltip = (
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>Hover me</TooltipTrigger>
          <TooltipContent>Save this list</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
    render(<div className="dark">{tooltip}</div>)
    assertReadableOnInk(screen.getByText('Save this list'))
  })

  it('merges a custom className', () => {
    const content = renderOpenTooltip('custom-tip')
    expect(content).toHaveClass('custom-tip')
    expect(content).toHaveClass('text-background')
  })
})

describe('IconTooltip', () => {
  it('shows the label when the icon control receives focus', async () => {
    render(
      <IconTooltip label="Lock pattern ai">
        <button type="button" aria-label="Lock pattern ai">
          icon
        </button>
      </IconTooltip>
    )
    fireEvent.focus(screen.getByRole('button', { name: 'Lock pattern ai' }))
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Lock pattern ai')
  })
})
