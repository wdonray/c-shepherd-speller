import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { useSession } from 'next-auth/react'
import HomePage from './page'
import type { WordList } from '@/models/WordList'

vi.mock('next-auth/react', () => ({ useSession: vi.fn() }))
const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))
const { getLists, notifyListsChanged } = vi.hoisted(() => ({ getLists: vi.fn(), notifyListsChanged: vi.fn() }))
vi.mock('@/lib/lists-api', () => ({
  getLists,
  notifyListsChanged,
  LISTS_CHANGED_EVENT: 'shepherd-speller:lists-changed',
}))

const { useBlockedVideos } = vi.hoisted(() => ({ useBlockedVideos: vi.fn() }))
vi.mock('@/hooks/useBlockedVideos', () => ({ useBlockedVideos }))

// useBlockedVideos reads the session via useSession, which throws without a
// SessionProvider; stub the hook so these tests render the real components.
useBlockedVideos.mockReturnValue({
  blockedVideos: [],
  blockedVideoIds: new Set<string>(),
  isLoaded: true,
  userId: null,
  blockVideo: vi.fn(),
  unblockVideo: vi.fn(),
})

const list: WordList = {
  id: 'l1',
  userId: 'u1',
  name: 'Week 5',
  patterns: [],
  createdAt: '2026-10-06T00:00:00.000Z',
  updatedAt: '2026-10-06T00:00:00.000Z',
}

const useSessionMock = vi.mocked(useSession)

function mockSession(session: unknown, status: 'loading' | 'authenticated' | 'unauthenticated') {
  useSessionMock.mockReturnValue({ data: session, status, update: async () => null } as never)
}

function stubFetch(handler: (url: string, init?: RequestInit) => Promise<unknown>) {
  const fetchMock = vi.fn(handler)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('Home page (/home)', () => {
  beforeEach(() => {
    useSessionMock.mockReset()
    getLists.mockResolvedValue([])
    useBlockedVideos.mockReturnValue({
      blockedVideos: [],
      blockedVideoIds: new Set<string>(),
      isLoaded: true,
      userId: 'u1',
      blockVideo: vi.fn(),
      unblockVideo: vi.fn(),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders the dashboard immediately while the session is loading (no auth gate)', async () => {
    mockSession(null, 'loading')
    render(<HomePage />)

    // The page no longer waits for the session check or the user sync
    // (issue #480): Dashboard mounts at once and shows its own skeleton.
    // The data fetch starts in parallel with the session check.
    expect(screen.getByRole('status', { name: 'Loading dashboard' })).toBeInTheDocument()
    expect(getLists).toHaveBeenCalled()

    await waitFor(() => {
      expect(screen.queryByText(/my word lists/i)).not.toBeInTheDocument()
    })
  })

  it('does not hold the dashboard on the user sync', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    // The sync lookup never settles; the dashboard must still render.
    stubFetch(() => new Promise(() => {}))

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
  })

  it('renders the dashboard after user sync', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
  })

  it('skips the POST when the user already exists', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    const fetchMock = stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/api/users?email=a%40b.c')
  })

  it('creates the user with a POST when the user record has no id', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    const fetchMock = stubFetch(async (url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? { ok: true, json: async () => ({ user: { id: 'u1' } }) }
        : { ok: true, json: async () => ({ user: {} }) }
    )

    render(<HomePage />)

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/users', expect.objectContaining({ method: 'POST' }))
    })
    const postCall = fetchMock.mock.calls.find((call) => call[1]?.method === 'POST')
    expect(JSON.parse(postCall?.[1]?.body as string)).toEqual({ email: 'a@b.c', name: 'Donray' })
  })

  it('notifies the dashboard to retry lists after creating the user record', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    // First sign-in: the parallel dashboard fetch may have hit the 403
    // "no user record yet" path before this POST lands (issue #480).
    stubFetch(async (url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? { ok: true, json: async () => ({ user: { id: 'u1' } }) }
        : { ok: true, json: async () => ({ user: {} }) }
    )

    render(<HomePage />)

    await waitFor(() => {
      expect(notifyListsChanged).toHaveBeenCalled()
    })
  })

  it('does not notify the dashboard when the user already exists', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
    expect(notifyListsChanged).not.toHaveBeenCalled()
  })

  it('does not notify the dashboard when the user create fails', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    stubFetch(async (url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? { ok: false, json: async () => ({ error: 'boom' }) }
        : { ok: true, json: async () => ({ user: {} }) }
    )

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
    expect(notifyListsChanged).not.toHaveBeenCalled()
  })

  it('does not call the API when the session has no email', async () => {
    mockSession({ user: { name: 'Donray' } }, 'authenticated')
    const fetchMock = stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('renders the dashboard when the user lookup returns an error', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    stubFetch(async () => ({ ok: false, json: async () => ({ error: 'boom' }) }))

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
  })

  it('renders the dashboard when user sync fails', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    stubFetch(async () => {
      throw new Error('network down')
    })

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText(/my word lists/i)).toBeInTheDocument()
    })
    expect(screen.queryByRole('status', { name: 'Loading dashboard' })).not.toBeInTheDocument()
  })

  it('navigates to the new-list page when the create action is clicked', async () => {
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    render(<HomePage />)

    // No lists yet, so the single create action is the empty-state CTA.
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Create your first list' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create your first list' }))
    expect(mockPush).toHaveBeenCalledWith('/lists/new')
  })

  it('navigates to the list page when Edit list is clicked on a card', async () => {
    getLists.mockResolvedValue([list])
    mockSession({ user: { email: 'a@b.c', name: 'Donray' } }, 'authenticated')
    stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    render(<HomePage />)

    await waitFor(() => {
      expect(screen.getByText('Week 5')).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Edit list' }))
    expect(mockPush).toHaveBeenCalledWith('/lists/l1')
  })

  it('uses Teacher fallback name when the session has no name', async () => {
    mockSession({ user: { email: 'a@b.c' } }, 'authenticated')
    const fetchMock = stubFetch(async (url: string, init?: RequestInit) =>
      init?.method === 'POST'
        ? { ok: true, json: async () => ({ user: { id: 'u1' } }) }
        : { ok: true, json: async () => ({ user: {} }) }
    )

    render(<HomePage />)

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith('/api/users', expect.objectContaining({ method: 'POST' }))
    })
    const postCall = fetchMock.mock.calls.find((call) => call[1]?.method === 'POST')
    expect(JSON.parse(postCall?.[1]?.body as string)).toEqual({ email: 'a@b.c', name: 'Teacher' })
  })

  it('scrolls to the top on mount and re-pins via rAF', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    // Run rAF callbacks synchronously so the re-pin loop is covered.
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0)
      return 1
    })
    mockSession({ user: { email: 'a@b.c' } }, 'authenticated')
    stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    render(<HomePage />)

    // 1 immediate + 2 rAF re-pins
    expect(scrollToSpy).toHaveBeenCalledTimes(3)
    expect(scrollToSpy).toHaveBeenCalledWith(0, 0)
    scrollToSpy.mockRestore()
    rafSpy.mockRestore()
  })

  it('cancels the pending rAF pin on unmount', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    let rafCallback: FrameRequestCallback | null = null
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallback = cb
      return 42
    })
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
    mockSession({ user: { email: 'a@b.c' } }, 'authenticated')
    stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    const { unmount } = render(<HomePage />)
    expect(rafCallback).not.toBeNull()
    unmount()

    expect(cancelSpy).toHaveBeenCalledWith(42)
    scrollToSpy.mockRestore()
    rafSpy.mockRestore()
    cancelSpy.mockRestore()
  })

  it('sets manual scroll restoration when supported and restores it on unmount', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    // jsdom lacks scrollRestoration; define it so the manual branch is covered.
    Object.defineProperty(window.history, 'scrollRestoration', {
      value: 'auto',
      writable: true,
      configurable: true,
    })
    mockSession({ user: { email: 'a@b.c' } }, 'authenticated')
    stubFetch(async () => ({ ok: true, json: async () => ({ user: { id: 'u1' } }) }))

    const { unmount } = render(<HomePage />)

    expect(window.history.scrollRestoration).toBe('manual')
    unmount()
    expect(window.history.scrollRestoration).toBe('auto')
    scrollToSpy.mockRestore()
  })
})
