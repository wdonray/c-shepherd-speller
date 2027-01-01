import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import PrebuiltWeekPage, { metadata } from './page'

vi.mock('@/components/PatternChartDisplay', () => ({
  default: ({ list, titleHeading }: { list: { name: string }; titleHeading?: boolean }) => (
    <div data-testid="pattern-chart" data-name={list.name}>
      {titleHeading && <h1>{list.name}</h1>}
    </div>
  ),
}))

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('notFound')
  },
  useRouter: () => ({ push: vi.fn() }),
}))

describe('PrebuiltWeekPage', () => {
  it('has preview metadata', () => {
    expect(metadata.title).toContain('Ready-made')
    expect(metadata.description).toContain('copy it to your lists')
  })

  it('renders a look-only chart preview for a known week', async () => {
    render(await PrebuiltWeekPage({ params: Promise.resolve({ id: 'prebuilt-g1-w01' }) }))
    expect(screen.getAllByRole('heading', { name: 'Grade 1 - Week 1' })).toHaveLength(1)
    expect(screen.getByText('Ready-made')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'My Spelling Lists' })).toHaveAttribute('href', '/lists')
    expect(screen.getByText(/This preview is just for looking/)).toBeInTheDocument()
    const chart = screen.getByTestId('pattern-chart')
    expect(chart).toHaveAttribute('data-name', 'Grade 1 - Week 1')
  })

  it('renders the Phase B copy and pull actions', async () => {
    render(await PrebuiltWeekPage({ params: Promise.resolve({ id: 'prebuilt-g1-w01' }) }))
    expect(screen.getByRole('button', { name: 'Copy to my lists' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add patterns to...' })).toBeInTheDocument()
  })

  it('calls notFound for an unknown week id', async () => {
    await expect(PrebuiltWeekPage({ params: Promise.resolve({ id: 'nope' }) })).rejects.toThrow('notFound')
  })

  it('shows the UFLI lesson range and disclaimer for a UFLI week', async () => {
    render(await PrebuiltWeekPage({ params: Promise.resolve({ id: 'ufli-g1-w03' }) }))
    expect(screen.getByRole('heading', { name: 'UFLI Grade 1 - Week 3' })).toBeInTheDocument()
    expect(screen.getByText(/UFLI Lessons 46-47/)).toBeInTheDocument()
    expect(screen.getByText(/Not created by, affiliated with, or endorsed by/)).toBeInTheDocument()
  })

  it('shows no lesson range or disclaimer for a standard week', async () => {
    render(await PrebuiltWeekPage({ params: Promise.resolve({ id: 'prebuilt-g1-w01' }) }))
    expect(screen.queryByText(/UFLI Lessons/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Not created by, affiliated with/)).not.toBeInTheDocument()
  })
})
