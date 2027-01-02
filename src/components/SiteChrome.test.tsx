import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { usePathname, useSearchParams, type ReadonlyURLSearchParams } from 'next/navigation'
import { SiteChrome } from './SiteChrome'

vi.mock('next/navigation', () => ({ usePathname: vi.fn(), useSearchParams: vi.fn() }))
vi.mock('./Header', () => ({ Header: () => <div data-testid="site-header" /> }))
vi.mock('./Footer', () => ({ Footer: () => <div data-testid="site-footer" /> }))

const usePathnameMock = vi.mocked(usePathname)
const useSearchParamsMock = vi.mocked(useSearchParams)

function searchParams(query = ''): ReadonlyURLSearchParams {
  return new URLSearchParams(query) as unknown as ReadonlyURLSearchParams
}

describe('SiteChrome', () => {
  beforeEach(() => {
    usePathnameMock.mockReset()
    useSearchParamsMock.mockReset()
    useSearchParamsMock.mockReturnValue(searchParams())
  })

  it('renders the header, footer, and full-width main on regular pages', () => {
    usePathnameMock.mockReturnValue('/home')
    render(
      <SiteChrome>
        <p>page content</p>
      </SiteChrome>
    )

    expect(screen.getByTestId('site-header')).toBeInTheDocument()
    expect(screen.getByTestId('site-footer')).toBeInTheDocument()
    const main = screen.getByRole('main')
    expect(main).toHaveTextContent('page content')
    expect(main.className).toContain('min-h-dvh')
  })

  it('reserves the 74px header space so the header popping in never shifts layout', () => {
    usePathnameMock.mockReturnValue('/home')
    const { container } = render(
      <SiteChrome>
        <p>page content</p>
      </SiteChrome>
    )

    const slot = screen.getByTestId('site-header').parentElement
    expect(slot?.className).toContain('min-h-[74px]')
    // The skip link is first (it is sr-only until focused, so it reserves
    // no layout space); the header slot follows it.
    expect(container.firstChild).toBe(screen.getByRole('link', { name: 'Skip to content' }))
    expect(container.children[1]).toBe(slot)
  })

  it('renders a chrome-free main on the landing page (it has its own header)', () => {
    usePathnameMock.mockReturnValue('/')
    render(
      <SiteChrome>
        <p>landing content</p>
      </SiteChrome>
    )

    expect(screen.queryByTestId('site-header')).not.toBeInTheDocument()
    expect(screen.queryByTestId('site-footer')).not.toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('landing content')
  })

  it('renders a chrome-free main on public SEO word-list pages (they carry the landing header)', () => {
    usePathnameMock.mockReturnValue('/word-lists/ufli-lesson-84-ai-ay')
    render(
      <SiteChrome>
        <p>word list content</p>
      </SiteChrome>
    )

    expect(screen.queryByTestId('site-header')).not.toBeInTheDocument()
    expect(screen.queryByTestId('site-footer')).not.toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('word list content')
  })

  it('keeps the header on the /display list picker: present mode starts at list selection', () => {
    usePathnameMock.mockReturnValue('/display')
    render(
      <SiteChrome>
        <p>picker content</p>
      </SiteChrome>
    )

    expect(screen.getByTestId('site-header')).toBeInTheDocument()
    expect(screen.getByTestId('site-footer')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('picker content')
  })

  it('renders a chrome-free full-bleed main in present mode (/display with a list selected)', () => {
    usePathnameMock.mockReturnValue('/display')
    useSearchParamsMock.mockReturnValue(searchParams('list=l1'))
    render(
      <SiteChrome>
        <p>display content</p>
      </SiteChrome>
    )

    expect(screen.queryByTestId('site-header')).not.toBeInTheDocument()
    expect(screen.queryByTestId('site-footer')).not.toBeInTheDocument()
    const main = screen.getByRole('main')
    expect(main).toHaveTextContent('display content')
    expect(main.className).not.toContain('container')
  })

  it('renders a chrome-free full-bleed main on print routes', () => {
    usePathnameMock.mockReturnValue('/lists/l1/print')
    render(
      <SiteChrome>
        <p>print content</p>
      </SiteChrome>
    )

    expect(screen.queryByTestId('site-header')).not.toBeInTheDocument()
    expect(screen.queryByTestId('site-footer')).not.toBeInTheDocument()
    const main = screen.getByRole('main')
    expect(main).toHaveTextContent('print content')
  })

  it('keeps the header and footer on screen for the worksheets print route', () => {
    // The sentence gap flow on this route is interactive screen UI, not the
    // print job (issue #436). The chrome hides only in the printed output.
    usePathnameMock.mockReturnValue('/lists/l1/worksheets/print')
    render(
      <SiteChrome>
        <p>gap content</p>
      </SiteChrome>
    )

    expect(screen.getByTestId('site-header')).toBeInTheDocument()
    expect(screen.getByTestId('site-footer')).toBeInTheDocument()
    expect(screen.getByTestId('site-header').parentElement?.className).toContain('print:hidden')
    expect(screen.getByTestId('site-footer').parentElement?.className).toContain('print:hidden')
    expect(screen.getByRole('main')).toHaveTextContent('gap content')
  })

  it.each(['/home', '/', '/word-lists/ufli-lesson-84-ai-ay', '/auth/signin', '/lists/l1/print', '/display'])(
    'renders a skip-to-content link targeting the main landmark on %s',
    (pathname) => {
      usePathnameMock.mockReturnValue(pathname)
      render(
        <SiteChrome>
          <p>page content</p>
        </SiteChrome>
      )

      const skipLink = screen.getByRole('link', { name: 'Skip to content' })
      expect(skipLink).toHaveAttribute('href', '#main-content')
      expect(skipLink.className).toContain('sr-only')
      expect(skipLink.className).toContain('focus:not-sr-only')
      expect(skipLink.className).toContain('print:hidden')
      const main = screen.getByRole('main')
      expect(main).toHaveAttribute('id', 'main-content')
      expect(main).toHaveAttribute('tabindex', '-1')
    }
  )
})
