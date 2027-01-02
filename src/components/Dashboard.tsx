'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { getLists, LISTS_CHANGED_EVENT } from '@/lib/lists-api'
import { HttpError } from '@/lib/error-toast'
import { getActivity, greetingForHour, timeAgo, type ActivityEvent } from '@/lib/activity'
import { getFeaturedVideos, searchSongVideos, PATTERN_VIDEOS, type PatternVideoEntry } from '@/data/pattern-videos'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useBlockedVideos } from '@/hooks/useBlockedVideos'
import type { WordList, PatternVideo } from '@/models/WordList'
import WordListCard from './WordListCard'
import PatternVideoModal from './PatternVideoModal'
import SongVideoCard from './SongVideoCard'
import { PatternMark } from './PatternMark'
import { reportError } from '@/lib/report-error'

interface DashboardProps {
  onNewList: () => void
  onEditList: (list: WordList) => void
}

const GETTING_STARTED_STEPS = [
  {
    title: 'Create a list',
    text: 'Pick one target sound, like long a, and name the list for your week.',
  },
  {
    title: 'Add patterns',
    text: 'Add one column per spelling. Size each column by how common the spelling is.',
  },
  {
    title: 'Present and practice',
    text: 'Project the pattern chart for the class, then review missed words together in practice mode.',
  },
]

/** Intro paragraph for the getting-started guide (shown only before the first list). */
const GETTING_STARTED_INTRO =
  'One pattern learned is dozens of words spelled. When students see words grouped by a shared spelling pattern, they learn the rule behind the words and can spell new words they have never seen. PatternSpell works with the program you already teach: CKLA, Fundations, UFLI, Words Their Way, or your own sequence.'

const ACTIVITY_META: Record<ActivityEvent['kind'], { label: string; chipClasses: string }> = {
  practiced: { label: 'Practiced', chipClasses: 'bg-leaf-soft text-leaf-ink' },
  presented: { label: 'Presented', chipClasses: 'bg-sky-soft text-sky-ink' },
  created: { label: 'Created', chipClasses: 'bg-plum-soft text-plum-ink' },
  edited: { label: 'Edited', chipClasses: 'bg-sun-soft text-sun-ink' },
  deleted: { label: 'Deleted', chipClasses: 'bg-coral-soft text-coral-ink' },
}

function GettingStarted() {
  return (
    <section aria-label="Getting started guide" className="space-y-4">
      <h2 className="text-2xl font-bold">Getting started with pattern-based spelling</h2>
      <p className="max-w-3xl text-muted-foreground">{GETTING_STARTED_INTRO}</p>
      <ol className="grid gap-4 md:grid-cols-3">
        {GETTING_STARTED_STEPS.map((step, i) => (
          <li key={step.title}>
            <Card className="h-full p-6">
              <span
                aria-hidden="true"
                className="mb-4 flex size-10 items-center justify-center rounded-full bg-sun text-xl font-extrabold text-chunk-sun-ink"
              >
                {i + 1}
              </span>
              <h3 className="mb-2 text-lg font-bold">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.text}</p>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  )
}

function RecentActivity({ events }: { events: ActivityEvent[] }) {
  if (events.length === 0) return null
  return (
    <section aria-label="Recent activity" className="space-y-4">
      <h2 className="text-2xl font-bold">Recent activity</h2>
      <ul className="space-y-2">
        {events.slice(0, 5).map((event) => {
          const meta = ACTIVITY_META[event.kind]
          return (
            <li key={event.id}>
              <Card className="flex flex-row items-center gap-4 p-4">
                <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-bold ${meta.chipClasses}`}>
                  {meta.label}
                </span>
                <p>
                  {event.listId ? (
                    <Link
                      href={`/lists/${encodeURIComponent(event.listId)}`}
                      className="font-medium text-sky-deep underline underline-offset-4"
                    >
                      {event.text}
                    </Link>
                  ) : (
                    event.text
                  )}
                  , <span className="text-muted-foreground">{timeAgo(event.at)}</span>
                </p>
              </Card>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Teacher dashboard: greeting, one primary action (New list, with
 * Practice and Present demoted beside it), lists, the song videos
 * spotlight, and recent activity. The getting started guide shows only
 * before the first list exists. The design audit proposed demoting song
 * videos to one quiet link; Donray overrode that on Jan 1, 2027 ("I like
 * the videos on the home screen"), so the section stays.
 *
 * The lists section previews the teacher's three most recently used lists.
 * Recency comes from the activity log (practiced, presented, created,
 * edited) when an event exists for the list, falling back to the list's
 * own updatedAt. The activity log is local-only and capped, so older or
 * cross-device work still ranks by updatedAt.
 */
function lastActivityAt(list: WordList, events: ActivityEvent[]): number {
  let latest = Date.parse(list.updatedAt)
  for (const event of events) {
    if (event.listId === list.id && event.at > latest) latest = event.at
  }
  return latest
}

/**
 * Dashboard skeleton. Mirrors the loaded layout for the common case (a
 * returning teacher with 1-3 lists): greeting plus the primary New list
 * action with Practice and Present demoted beside it, the lists header
 * and card grid, then the song videos spotlight (its layout is fixed:
 * h2, subline, search box, three cards, browse-all button). The
 * getting-started guide is not mirrored: it only appears for a teacher
 * with no lists, which the skeleton cannot know in advance, and guessing
 * either way would shift the page for the other group.
 */
export function DashboardSkeleton() {
  return (
    <div className="space-y-10" role="status" aria-label="Loading dashboard" aria-busy="true">
      {/* Header: matches the loaded greeting + quick action row */}
      <div className="flex flex-wrap items-center justify-between gap-3" aria-hidden="true">
        <div className="h-9 w-64 animate-pulse rounded-xl bg-line/60" />
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-14 w-32 animate-pulse rounded-2xl bg-line/60" />
          <div className="h-11 w-24 animate-pulse rounded-xl bg-line/40" />
          <div className="h-11 w-24 animate-pulse rounded-xl bg-line/40" />
        </div>
      </div>
      {/* My word lists: matches the loaded section (header row + card grid) */}
      <div className="space-y-4" aria-hidden="true">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="h-8 w-48 animate-pulse rounded-xl bg-line/60" />
          <div className="h-11 w-32 animate-pulse rounded-2xl bg-line/60" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="relative overflow-hidden">
              {/* accent bar */}
              <div className="h-2 w-full animate-pulse bg-line/60" />
              <div className="flex flex-1 flex-col gap-3 p-6">
                {/* title + week badge row */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="h-7 w-2/3 animate-pulse rounded-lg bg-line/60" />
                  <div className="h-6 w-20 animate-pulse rounded-full bg-line/40" />
                </div>
                {/* pattern/word count line */}
                <div className="h-5 w-1/3 animate-pulse rounded-lg bg-line/60" />
                {/* pattern preview: same grid, tile padding, gaps, and power-bar segments as WordListCard */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {[0, 1].map((j) => (
                    <div key={j} className="flex flex-col gap-1.5 rounded-xl bg-line/20 px-3 py-2">
                      <div className="h-5 w-3/4 animate-pulse rounded bg-line/40" />
                      <div className="flex gap-1.5">
                        {[0, 1, 2].map((k) => (
                          <div key={k} className="h-2.5 w-6 animate-pulse rounded-full bg-line/40" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {/* action buttons: "Edit list" + "Present" (size="sm") */}
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <div className="h-9 w-24 animate-pulse rounded-2xl bg-line/60" />
                  <div className="h-9 w-24 animate-pulse rounded-2xl bg-line/40" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
      {/* Song videos: matches the loaded spotlight (h2 + subline + search + 3 cards + browse-all) */}
      <div className="space-y-4" aria-hidden="true">
        <div>
          <div className="h-8 w-48 animate-pulse rounded-xl bg-line/60" />
          <div className="mt-1 h-5 w-96 max-w-full animate-pulse rounded-lg bg-line/40" />
        </div>
        <div className="max-w-md space-y-1.5">
          <div className="h-5 w-36 animate-pulse rounded-lg bg-line/40" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-line/40" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-[20px] border-2 border-line">
              <div className="aspect-video w-full animate-pulse bg-line/60" />
              <div className="space-y-2 p-4">
                <div className="h-5 w-full animate-pulse rounded-lg bg-line/60" />
                <div className="h-4 w-1/2 animate-pulse rounded-lg bg-line/40" />
                <div className="h-4 w-2/3 animate-pulse rounded-lg bg-line/40" />
              </div>
            </div>
          ))}
        </div>
        <div className="h-11 w-56 animate-pulse rounded-2xl bg-line/40" />
      </div>
    </div>
  )
}

/**
 * Song video spotlight (issues #401, #439): three featured picks plus one
 * search box instead of the old chip wall, with a single "Browse all" link
 * to the full /videos catalog. A card opens the player modal in
 * browse-only mode (no attach or hide here; signed-in teachers get the
 * add-to-list flow, issue #449). The collection is static local data, so
 * it renders with no loading state of its own; the teacher's hidden videos
 * (issue #443) arrive via props from Dashboard, which gates its skeleton
 * on them so the card count never changes after first paint.
 */
function SongVideosSection({
  blockedVideoIds,
  onHideVideo,
  canAddToList,
}: {
  /** Video IDs the teacher has hidden; filtered out of the spotlight. */
  blockedVideoIds: Set<string>
  /** Hide a video for this teacher; undefined for signed-out visitors. */
  onHideVideo: ((video: { videoId: string; title: string; channel?: string }) => void) | undefined
  /** Signed-in teachers get the "Add to list" flow in the player modal. */
  canAddToList: boolean
}) {
  const [query, setQuery] = useState('')
  const [playing, setPlaying] = useState<{ videos: PatternVideo[]; startId: string } | null>(null)

  const visible = PATTERN_VIDEOS.filter((entry) => !blockedVideoIds.has(entry.videoId))
  const matches = query.trim() ? searchSongVideos(query).filter((entry) => !blockedVideoIds.has(entry.videoId)) : null
  const shown = (matches ?? getFeaturedVideos().filter((entry) => !blockedVideoIds.has(entry.videoId))).slice(0, 3)

  const browseHref = query.trim() ? `/videos?q=${encodeURIComponent(query.trim())}` : '/videos'
  const browseLabel = matches ? `See all ${matches.length} matching videos` : `Browse all ${visible.length} song videos`

  const playEntry = (entry: PatternVideoEntry) => {
    setPlaying({
      videos: shown.map((e) => ({
        videoId: e.videoId,
        title: e.title,
        channel: e.channel,
        source: 'curated' as const,
      })),
      startId: entry.videoId,
    })
  }

  return (
    <section aria-label="Song videos" className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold">Song videos</h2>
        <p className="text-sm text-muted-foreground">
          Phonics songs for spelling patterns. Pick one to play it, or add it to a pattern in one of your spelling
          lists.
        </p>
      </div>
      <div className="max-w-md space-y-1.5">
        <Label htmlFor="song-video-search">Search song videos</Label>
        <Input
          id="song-video-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Song title, channel, or pattern (ai, sh, ar)"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((entry) => (
          <SongVideoCard
            key={entry.videoId}
            entry={entry}
            onPlay={playEntry}
            onHide={onHideVideo ? (video) => onHideVideo(video) : undefined}
          />
        ))}
      </div>
      <div>
        <Button variant="secondary" asChild>
          <Link href={browseHref}>{browseLabel}</Link>
        </Button>
      </div>
      {playing && (
        <PatternVideoModal
          title="Song videos"
          videos={playing.videos}
          startPlayingId={playing.startId}
          canAddToList={canAddToList}
          onClose={() => setPlaying(null)}
        />
      )}
    </section>
  )
}

export default function Dashboard({ onNewList, onEditList }: DashboardProps) {
  const { data: session, status } = useSession()
  const { blockedVideoIds, blockVideo, userId, isLoaded: blockedLoaded } = useBlockedVideos()
  const [lists, setLists] = useState<WordList[]>([])
  const [listsLoading, setListsLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [activity, setActivity] = useState<ActivityEvent[]>([])

  const loadLists = useCallback(() => {
    // The list fetch starts on mount, in parallel with the client-side
    // session check (issue #480): the server middleware is the real auth
    // gate (redirects signed-out page visits, 401s API calls), so waiting
    // for useSession to resolve first only added a sequential round trip.
    // fetch sends the session cookie; the API scopes data by it. A signed
    // out visitor gets a 401, which means "not signed in", not an
    // application error: never report to Sentry, never show the error card.
    setListsLoading(true)
    setLoadError(false)
    getLists()
      .catch(async (error: unknown) => {
        if (!(error instanceof HttpError) || error.status !== 403) throw error
        // A 403 right after sign-in usually means the user record is not
        // provisioned or not yet visible through the EmailIndex GSI, not a
        // real failure (GitHub #583). The skeleton stays up during the
        // wait; one delayed retry keeps a brand-new teacher off the error
        // card. A second failure falls through to the error handling below.
        await new Promise((resolve) => setTimeout(resolve, 1000))
        return getLists()
      })
      .then(setLists)
      .catch((error: unknown) => {
        if (error instanceof HttpError && error.status === 401) {
          // Session expired between page load and fetch: signed out, not an error.
          setLists([])
          setLoadError(false)
          return
        }
        reportError(error, { location: 'Dashboard.loadLists' })
        setLoadError(true)
      })
      .finally(() => setListsLoading(false))
  }, [])

  // The list fetch starts on mount and no longer re-runs on session changes
  // (issue #480). Clear private lists explicitly when the session is lost
  // while the dashboard is mounted (cross-tab sign-out, session refresh),
  // so stale lists never render as if the teacher were still signed in.
  // Kept separate from the fetch effect so the initial load stays parallel
  // with the session check.
  useEffect(() => {
    if (status === 'unauthenticated') {
      setLists([])
    }
  }, [status])

  useEffect(() => {
    loadLists()
    setActivity(getActivity())
    const reload = () => {
      loadLists()
      setActivity(getActivity())
    }
    window.addEventListener(LISTS_CHANGED_EVENT, reload)
    return () => window.removeEventListener(LISTS_CHANGED_EVENT, reload)
  }, [loadLists])

  const firstName = session?.user?.name?.trim().split(/\s+/)[0]
  const greeting = `${greetingForHour(new Date().getHours())}${firstName ? `, ${firstName}` : ''}`

  // The hidden-video list changes the spotlight card count, so it
  // resolves inside the same loading state as the lists: a second fetch
  // after first paint would shift the page (issue #443). The skeleton
  // also stays up while the session is still resolving (issue #480): the
  // blocked-video load only starts once the session is authenticated, so
  // rendering the dashboard on the lists alone would flash the skeleton
  // back when the session flips.
  const loading = listsLoading || status === 'loading' || (status === 'authenticated' && !blockedLoaded)
  const hasLists = lists.length > 0

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      {loading ? (
        <DashboardSkeleton />
      ) : loadError ? (
        <Card className="mx-auto max-w-xl border-coral bg-coral-soft p-8 text-center" role="alert">
          <h2 className="mb-2 text-2xl font-bold text-coral-ink">Could not load your lists</h2>
          <p className="mb-6">Check your connection and try again. Your lists are safe.</p>
          <Button variant="destructive" onClick={loadLists} className="self-center">
            Try again
          </Button>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-bold">{greeting}</h1>
            {hasLists && (
              <section aria-label="Quick actions" className="flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={onNewList}>
                  New list
                </Button>
                <Button variant="ghost" asChild>
                  <Link href="/practice">Practice</Link>
                </Button>
                <Button variant="ghost" asChild>
                  <Link href="/display">Present</Link>
                </Button>
              </section>
            )}
          </div>

          <section aria-label="My word lists" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">My word lists ({lists.length})</h2>
                {lists.length > 3 && (
                  <p className="text-sm text-muted-foreground">Showing your three most recently used lists.</p>
                )}
              </div>
              {lists.length > 0 && (
                <Button variant="secondary" asChild>
                  <Link href="/lists">{lists.length > 3 ? `View all ${lists.length} lists` : 'View all lists'}</Link>
                </Button>
              )}
            </div>
            {lists.length === 0 ? (
              <Card className="mx-auto max-w-3xl p-8 text-center">
                <PatternMark label="PatternSpell logo" className="mx-auto mb-6 size-28" />
                <h3 className="mb-2 text-2xl font-bold">No word lists yet</h3>
                <p className="mx-auto mb-6 max-w-xl text-muted-foreground">
                  Group words by the spelling pattern for a target sound. For the long a sound, you might create
                  patterns for a_e (cake, bake), ai (rain, pain), and ay (day, play). Then present the chart to your
                  class, with every word visible at once.
                </p>
                <Button size="lg" onClick={onNewList} className="self-center">
                  Create your first list
                </Button>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[...lists]
                  .sort((a, b) => lastActivityAt(b, activity) - lastActivityAt(a, activity))
                  .slice(0, 3)
                  .map((list) => (
                    <WordListCard key={list.id} list={list} onOpen={onEditList} primaryLabel="Edit list" />
                  ))}
              </div>
            )}
          </section>

          <SongVideosSection
            blockedVideoIds={blockedVideoIds}
            onHideVideo={userId ? (video) => void blockVideo(video) : undefined}
            canAddToList={status === 'authenticated'}
          />

          {!hasLists && <GettingStarted />}

          <RecentActivity events={activity} />
        </>
      )}
    </div>
  )
}
