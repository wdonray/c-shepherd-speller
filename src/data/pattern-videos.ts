/**
 * Curated bank of phonics song videos per spelling pattern (issue #401).
 *
 * Every entry was verified via YouTube oEmbed: video IDs and channel
 * names are verbatim and never invented. Titles are cleaned for display
 * (design audit finding 16): hashtags, emoji, channel names, and SEO
 * suffixes are stripped, keeping the pattern the song teaches, since the
 * channel already shows on its own line. The bank is local data;
 * the in-app search searches this bank plus the teacher's own attached
 * videos, never the live YouTube index.
 */
import type { PatternVideo } from '@/models/WordList'

/** One curated bank entry: a video plus the patterns it covers. */
export interface PatternVideoEntry {
  videoId: string
  title: string
  channel: string
  patterns: string[]
}

/**
 * The curated bank. Pattern keys are lowercase spelling-pattern text,
 * matching normalizePattern.
 */
export const PATTERN_VIDEOS: PatternVideoEntry[] = [
  {
    videoId: 'GdmcWQCbqY8',
    title: 'When Two Vowels Go Walking (Vowel Teams)',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['ai', 'ay', 'ea', 'ie', 'oa', 'ue'],
  },
  {
    videoId: 'mxVWScxsOsc',
    title: 'Silent E',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['a_e', 'i_e', 'o_e', 'u_e'],
  },
  {
    videoId: 'ZfbWOTCgRE0',
    title: 'The Vowel Teams Song: Long E',
    channel: 'Scratch Garden',
    patterns: ['ee', 'ea'],
  },
  {
    videoId: '5q65IDzLhds',
    title: 'Long E Teams (ee, ea)',
    channel: 'Bright Learning world',
    patterns: ['ee', 'ea'],
  },
  {
    videoId: 'Cm4OnFLl5Uw',
    title: 'Letter E Song',
    channel: 'Have Fun Teaching',
    patterns: ['ee', 'ea', 'e'],
  },
  {
    videoId: 'QSU9Y-NYJDk',
    title: 'EE and EA Phonics Game',
    channel: 'Spin the Wheel',
    patterns: ['ee', 'ea'],
  },
  {
    videoId: 'NK8_Tvu6bJk',
    title: 'Digraphs Song',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['sh', 'th', 'ch', 'wh'],
  },
  {
    videoId: 'vJWKudfRipc',
    title: 'SH Digraph Sound',
    channel: "Rock 'N Learn",
    patterns: ['sh'],
  },
  {
    videoId: 'x5KapgWPxxE',
    title: 'CH, SH, and TH Digraphs',
    channel: 'Auntie Ruth',
    patterns: ['ch', 'sh', 'th'],
  },
  {
    videoId: 'cXxn8UVLAH0',
    title: 'The Voiceless TH Sound',
    channel: 'Smile and Learn - English',
    patterns: ['th'],
  },
  {
    videoId: 'Lep6kF_s8eQ',
    title: 'Digraph Rap',
    channel: 'Fun Kids English',
    patterns: ['sh', 'ch', 'ou'],
  },
  {
    videoId: 'qEgggBAF_nw',
    title: 'Digraph CK',
    channel: '4 Minute Phonics',
    patterns: ['ck'],
  },
  {
    videoId: 'Xi2gD3TsmTg',
    title: 'Bossy-R Pirate (AR)',
    channel: 'Phonics Garden',
    patterns: ['ar'],
  },
  {
    videoId: 'DHC-GWFNSL0',
    title: 'The Rules of Bossy R',
    channel: 'Netflix Jr.',
    patterns: ['ar', 'or', 'er', 'ir', 'ur'],
  },
  {
    videoId: 'mr6TitJodII',
    title: 'Bossy R: ER, IR, and UR Words',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['er', 'ir', 'ur'],
  },
  {
    videoId: 'XSOVfpapSXA',
    title: 'The Diphthong Song',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['oi', 'oy', 'ou', 'ow', 'au', 'aw'],
  },
  {
    videoId: '8vAd5qEGqdM',
    title: 'The Sound of AW and AU',
    channel: 'English4abc',
    patterns: ['au', 'aw'],
  },
  {
    videoId: 'KGZFmW3uPJE',
    title: 'Letter A Song',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['a'],
  },
  {
    videoId: '0Au0bE0WxBc',
    title: 'Vowel Sound Workout',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['a', 'e', 'i', 'o', 'u'],
  },
  // Added for issue #495 (Oct 2026 research pass): every pattern group now
  // has at least two videos. Each entry verified via YouTube oEmbed;
  // titles and channels are verbatim and never invented.
  {
    videoId: '94eOpBrVmwY',
    title: 'NG Digraph: The Final Sound',
    channel: 'English4abc',
    patterns: ['ng'],
  },
  {
    videoId: 'd272ehgASnI',
    title: 'NG Sound Song',
    channel: 'Smiley Rhymes',
    patterns: ['ng'],
  },
  {
    videoId: '9K70YXyyJ_M',
    title: 'How to Use NG in Words',
    channel: 'Netflix Jr.',
    patterns: ['ng'],
  },
  {
    videoId: 'yqVqNaIZHOw',
    title: 'CK Digraph (C + K)',
    channel: 'English4abc',
    patterns: ['ck'],
  },
  {
    videoId: 'rGOtW405L1o',
    title: 'WH Digraph Sound',
    channel: "Rock 'N Learn",
    patterns: ['wh'],
  },
  {
    videoId: 'atUdWa0UqAM',
    title: 'The Sound of WH',
    channel: 'English4abc',
    patterns: ['wh'],
  },
  {
    videoId: 'bp8arskkcXg',
    title: 'Look Out for Bossy R',
    channel: 'Jack Hartmann Kids Music Channel',
    patterns: ['ar', 'or', 'er', 'ir', 'ur'],
  },
  {
    videoId: 'Eq2pUspQo0g',
    title: 'Digraph Rap #2',
    channel: 'Fun Kids English',
    patterns: ['ar', 'ir', 'or', 'ow'],
  },
  {
    videoId: 'HILiE1m1rP0',
    title: 'How Do OI and OY Sound?',
    channel: 'Netflix Jr.',
    patterns: ['oi', 'oy'],
  },
  {
    videoId: 'p63GORjHBN0',
    title: 'OY Sound Song',
    channel: 'Hello Carrie',
    patterns: ['oy'],
  },
  {
    videoId: '1ZZ6mVwuvRE',
    title: 'Digraph Rap #3',
    channel: 'Fun Kids English',
    patterns: ['oy', 'ai', 'ow', 'ay'],
  },
  {
    videoId: 'fR-BLFZyAWs',
    title: 'The Vowel Song (a, e, i, o, u)',
    channel: 'Maple Leaf Learning',
    patterns: ['a', 'e', 'i', 'o', 'u'],
  },
  {
    videoId: '4TjcT7Gto3U',
    title: 'The Vowel Song: Long and Short Vowels',
    channel: 'Scratch Garden',
    patterns: ['i', 'o', 'u'],
  },
  {
    videoId: 'd-fjJBdXR0E',
    title: "Between the Lions: What's Cooking?",
    channel: 'BTLfanatic',
    patterns: ['o'],
  },
  {
    videoId: 'lhikrG4PJfQ',
    title: 'Phonics Songs Group 4 (ai, oa, ie, ee, or)',
    channel: 'Primary World',
    patterns: ['ai', 'oa', 'ie', 'ee', 'or'],
  },
  {
    videoId: 'eoy1JXYPn6w',
    title: 'AY: How to Read',
    channel: 'Kids vs Life',
    patterns: ['ay'],
  },
  {
    videoId: 'ozEKeEN5uKc',
    title: 'Word Families Song: AY',
    channel: 'Miss Nina - Music & Movement for Preschool',
    patterns: ['ay'],
  },
  {
    videoId: 'OPGs-RdA6dM',
    title: 'Long Vowel Sounds: UE and EW',
    channel: 'Little Fox - Kids Stories and Songs',
    patterns: ['ue'],
  },
  {
    videoId: 'QxhF1RZdAIc',
    title: 'UE: How to Read',
    channel: 'Kids vs Life',
    patterns: ['ue'],
  },
]

/** Normalize a pattern string for bank lookup: lowercase, trimmed. */
export function normalizePattern(pattern: string): string {
  return pattern.trim().toLowerCase()
}

function toPatternVideo(entry: PatternVideoEntry): PatternVideo {
  return { videoId: entry.videoId, title: entry.title, channel: entry.channel, source: 'curated' }
}

/**
 * Curated videos covering the given spelling pattern text. Matching is on
 * the normalized pattern; unknown patterns get an empty list, never a guess.
 */
export function getVideosForPattern(pattern: string): PatternVideo[] {
  const normalized = normalizePattern(pattern)
  return PATTERN_VIDEOS.filter((entry) => entry.patterns.includes(normalized)).map(toPatternVideo)
}

function matchesQuery(video: PatternVideo, query: string): boolean {
  return video.title.toLowerCase().includes(query) || (video.channel?.toLowerCase().includes(query) ?? false)
}

/**
 * Search the curated bank plus the teacher's own attached videos
 * (the `extra` list) by title or channel, case-insensitive. Never touches
 * the live YouTube index: there is no YouTube Data API key. Results are
 * de-duplicated by video ID; the bank entry wins on a clash.
 */
export function searchVideos(query: string, extra: PatternVideo[] = []): PatternVideo[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const seen = new Set<string>()
  const results: PatternVideo[] = []
  for (const video of [...PATTERN_VIDEOS.map(toPatternVideo), ...extra]) {
    if (seen.has(video.videoId) || !matchesQuery(video, q)) continue
    seen.add(video.videoId)
    results.push(video)
  }
  return results
}

/**
 * Plain-language pattern groups for the browse filter (issue #439). The
 * bank's 30+ raw pattern tags collapsed into one dropdown would still be a
 * 30-choice decision behind a click; these six teacher-friendly groups keep
 * the choice small. Every bank pattern belongs to exactly one group (pinned
 * by test).
 */
export interface PatternVideoGroup {
  /** Teacher-facing label, e.g. "Bossy r". */
  label: string
  /** Bank pattern tags in this group. */
  patterns: string[]
}

export const PATTERN_GROUPS: PatternVideoGroup[] = [
  { label: 'Short vowels', patterns: ['a', 'e', 'i', 'o', 'u'] },
  { label: 'Long vowel teams', patterns: ['ai', 'ay', 'ea', 'ee', 'ie', 'oa', 'ue'] },
  { label: 'Silent e', patterns: ['a_e', 'i_e', 'o_e', 'u_e'] },
  { label: 'Digraphs', patterns: ['sh', 'th', 'ch', 'wh', 'ck', 'ng'] },
  { label: 'Bossy r', patterns: ['ar', 'or', 'er', 'ir', 'ur'] },
  { label: 'Diphthongs', patterns: ['oi', 'oy', 'ou', 'ow', 'au', 'aw'] },
]

/** The plain-language pattern groups driving the browse page filter. */
export function getPatternGroups(): PatternVideoGroup[] {
  return PATTERN_GROUPS
}

/**
 * The homepage spotlight (issue #439): three featured picks from the
 * curated bank, chosen for diverse coverage (vowel teams, silent e,
 * digraphs). Explicit IDs, not bank order, so reordering the bank never
 * silently changes the homepage.
 */
const FEATURED_VIDEO_IDS = ['GdmcWQCbqY8', 'mxVWScxsOsc', 'NK8_Tvu6bJk']

export function getFeaturedVideos(): PatternVideoEntry[] {
  const byId = new Map(PATTERN_VIDEOS.map((entry) => [entry.videoId, entry]))
  return FEATURED_VIDEO_IDS.map((id) => byId.get(id)).filter((entry) => entry !== undefined)
}

/**
 * Search the curated bank by title, channel, or pattern tag,
 * case-insensitive, in bank order. Blank query returns no matches; callers
 * show featured picks or the full bank instead.
 */
export function searchSongVideos(query: string): PatternVideoEntry[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return PATTERN_VIDEOS.filter(
    (entry) =>
      entry.title.toLowerCase().includes(q) ||
      entry.channel.toLowerCase().includes(q) ||
      entry.patterns.some((pattern) => pattern.includes(q))
  )
}

/**
 * Whether the video ID is in the curated bank (issue #458). Pasted links
 * that match a bank video are already in every teacher's collection by
 * definition, so they are never stored in her personal library.
 */
export function isCuratedVideo(videoId: string): boolean {
  return PATTERN_VIDEOS.some((entry) => entry.videoId === videoId)
}

/**
 * The teacher's full song-video collection (issue #458): the curated bank
 * plus everything she added by pasting links, in the order added. Her
 * videos append after the bank so the familiar curated layout stays
 * stable. De-duplicated by video ID with the bank winning on a clash, so a
 * bank video stored in her library by mistake still renders once.
 */
export function getCollectionVideos(library: PatternVideo[]): PatternVideo[] {
  const bankIds = new Set(PATTERN_VIDEOS.map((entry) => entry.videoId))
  const mine = library.filter((video) => !bankIds.has(video.videoId))
  return [...PATTERN_VIDEOS.map(toPatternVideo), ...mine]
}
