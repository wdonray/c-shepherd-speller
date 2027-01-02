'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { WordList, SpellingPattern, PatternFrequency, PatternVideo } from '@/models/WordList'
import { Volume2Icon, LockIcon, LockOpenIcon, PencilIcon, PlayIcon, EyeIcon, EyeOffIcon } from 'lucide-react'
import { PowerBar, FREQUENCY_LABELS, type PowerBarLevel } from '@/components/ui/power-bar'
import { IconTooltip } from '@/components/ui/tooltip'
import { speak } from '@/lib/tts'
import { getPatternUnderlineRanges } from '@/lib/pattern-underline'
import { getSoundType, SOUND_TYPE_BORDER, SOUND_TYPE_UNDERLINE_COLOR } from '@/lib/sound-type'
import PatternRuleEditor from './PatternRuleEditor'
import PatternVideoModal from './PatternVideoModal'
import AnimatedRuleSlot from './AnimatedRuleSlot'
import { useBlockedVideos } from '@/hooks/useBlockedVideos'

interface PatternChartDisplayProps {
  list: WordList
  /** When provided, each column header gets a lock/unlock toggle for progressive reveal. */
  onToggleLock?: (patternId: string) => void
  /**
   * When provided, each column header gets a show/hide toggle for the
   * pattern's frequency row (issue #510). Omitted for display-only usages
   * (print, sample chart, prebuilt lists), mirroring onToggleLock.
   */
  onToggleFrequency?: (patternId: string) => void
  /**
   * The list's classroom rules by pattern text. The class rule wins over
   * the pattern's unscoped rule when both exist (issue #263 moved
   * management off the chart to the list page; issue #372 put editing back
   * on the present chart behind a pencil icon).
   */
  classRules?: Record<string, string> | null
  /**
   * Persist one pattern's rule from the present chart (issue #372). When
   * provided, the rule callout gets a pencil icon at its right side that
   * opens the rule editor modal. Omitted for display-only usages (print,
   * sample chart).
   */
  onSaveRule?: (patternId: string, patternText: string, rule: string) => Promise<void>
  /**
   * Persist one pattern's attached song videos (issue #401). When provided,
   * each present-mode column header gets a subtle play button next to the
   * lock toggle that opens the video modal. Omitted for display-only usages
   * (print, sample chart).
   */
  onSaveVideos?: (patternId: string, videos: PatternVideo[]) => Promise<void>
  /** The classroom's display name, shown in the rule editor modal. */
  className?: string | null
  /**
   * Whether the rule display under the column headers is shown (issue #310).
   * Default true preserves current behavior; the parent renders a toggle.
   */
  showRules?: boolean
  /**
   * 'present' is the interactive projector chart. 'print' renders a
   * non-interactive poster: locked patterns are excluded entirely, words are
   * plain text, and all buttons are hidden.
   */
  variant?: 'present' | 'print'
  /**
   * Whether to underline the spelling-pattern letters inside each word chip
   * on the present chart (issue #264). Default false: underlines stay off
   * until the teacher turns them on with the header toggle. The printed
   * poster never underlines.
   */
  showUnderlines?: boolean
  /**
   * Render the chart title as the page h1. Present mode and the prebuilt
   * preview set this so the chart title is the only title on the page
   * (design audit finding 21); print and the landing sample keep a plain
   * paragraph because their pages carry their own heading.
   */
  titleHeading?: boolean
}

const FREQUENCY_LEVEL: Record<PatternFrequency, PowerBarLevel> = {
  common: 3,
  'less-common': 2,
  rare: 1,
}

/**
 * Sort key for column order. Patterns without a frequency (issue #548)
 * sort last, after Rare, in their original relative order (stable sort).
 */
function frequencySortLevel(frequency: PatternFrequency | undefined): number {
  return frequency === undefined ? 0 : FREQUENCY_LEVEL[frequency]
}

/**
 * Column border color comes from the pattern's sound type (vowels green,
 * consonants red, bossy R blue). Frequency is shown by the power-bar length
 * only, never by color, so the bar and its label stay neutral.
 */

/**
 * Pattern chart display mode: list name header, one equal-width column per
 * spelling pattern ordered by frequency (most common first), a power-bar
 * gauge in each header showing how common the spelling is, and words as
 * tappable chips in a responsive grid (issue #488). The projector-friendly
 * replacement for the old tree view. Stays light in dark mode.
 *
 * Designed for projectors: large text, high contrast, keyboard accessible,
 * every word visible at once.
 *
 * variant="print" renders the same chart as a non-interactive poster for
 * printing: locked patterns are excluded entirely, words are plain text,
 * and all buttons and the caption are hidden.
 */
export default function PatternChartDisplay({
  list,
  onToggleLock,
  onToggleFrequency,
  classRules,
  onSaveRule,
  onSaveVideos,
  className,
  showRules = true,
  variant = 'present',
  showUnderlines = false,
  titleHeading = false,
}: PatternChartDisplayProps) {
  /**
   * The pattern whose song-video modal is open (issue #401). Stored as an
   * id and resolved against the live list each render, so the modal always
   * sees the latest attached videos after a save.
   */
  const [videoPatternId, setVideoPatternId] = useState<string | null>(null)
  const videoPattern = videoPatternId ? list.patterns.find((p) => p.id === videoPatternId) : undefined
  /**
   * The last song-video save failure, shown inside the modal (issue #401).
   * The modal applies edits immediately, so a rejected save reverts the
   * list behind it; this tells the teacher why. Cleared on the next save
   * attempt and whenever the modal opens.
   */
  const [videoSaveError, setVideoSaveError] = useState<string | null>(null)
  /** The teacher's hidden videos, for filtering video suggestions and search (issue #443). */
  const { blockedVideoIds, blockVideo, userId } = useBlockedVideos()
  const isPrint = variant === 'print'

  const { columns, allLocked } = useMemo(() => {
    // The printed poster matches what is currently taught: locked patterns
    // are excluded entirely.
    const teachable = isPrint ? list.patterns.filter((p) => !p.isLocked) : list.patterns

    // Most common spelling first; patterns without a frequency sort last.
    // Deliberate since issue #98: the order itself teaches students which
    // spelling to try first, so it intentionally differs from the editor
    // order when frequencies differ. The chart labels that order under the
    // title (see ordersByFrequency below) so the reordering is never silent.
    const columns = [...teachable].sort((a, b) => frequencySortLevel(b.frequency) - frequencySortLevel(a.frequency))
    const allLocked = columns.length > 0 && columns.every((p) => p.isLocked)
    return { columns, allLocked }
  }, [list, isPrint])

  // The frequency order only reorders anything when two columns sit at
  // different levels (no frequency counts as its own last level). Only then
  // does the chart carry the "Most common spelling first" label under the
  // title; when every column shares a level the order matches the editor
  // and the label would be noise on the projector. The printed poster stays
  // clean paper, so the label is present-mode only.
  const ordersByFrequency =
    !isPrint && columns.length > 1 && new Set(columns.map((p) => frequencySortLevel(p.frequency))).size > 1

  /** The rule a column shows: the classroom's rule wins over the pattern's own. */
  const effectiveRule = (pattern: SpellingPattern) => classRules?.[pattern.pattern] ?? pattern.rule

  // Design audit finding 8: an empty "No rule yet" box is dead weight on the
  // projector, so empty slots render no visible box. When another unlocked
  // column does show a rule, the empty column still reserves the slot's
  // height invisibly so the word chips stay level and adding a rule later
  // does not shift the column (the alignment issue #370 protected).
  const anyRule = columns.some((p) => !p.isLocked && effectiveRule(p))

  // Print keeps the old side-by-side flex row sizing; present-mode columns
  // are grid items, so no inline flex sizing applies.
  const columnStyle = isPrint ? { flex: '1 1 0', minWidth: 220 } : undefined

  // Issue #420: whether any unlocked column shows a keyword image or emoji.
  // When true, every present-mode column reserves the same fixed-height
  // visual slot above the rule callout, so the rule boxes share a top edge
  // whether or not the column has its own visual. Lists with no visuals
  // render nothing there, exactly as before.
  const hasKeywordVisual = columns.some((p) => !p.isLocked && (p.keywordImage || p.keywordEmoji))

  // Present-mode grid tracks are capped at a consistent column width and
  // centered, so one or two patterns render at the same size as a full
  // three-column row instead of stretching. The track count follows the
  // pattern count so a lone column lands in the middle of the screen.
  let presentTracks = 'sm:grid-cols-[repeat(2,minmax(0,420px))] lg:grid-cols-[repeat(3,minmax(0,420px))]'
  if (columns.length === 1) {
    presentTracks = 'sm:grid-cols-[minmax(0,420px)]'
  } else if (columns.length === 2) {
    presentTracks = 'sm:grid-cols-[repeat(2,minmax(0,420px))]'
  }

  /**
   * The pencil trigger for the rule editor (issue #372, extended to empty
   * slots by issue #410): an accessible round button that opens the editor
   * for the pattern, whether or not a rule exists yet.
   */
  const ruleEditorTrigger = (pattern: SpellingPattern) => (open: () => void) => (
    <IconTooltip label={`Edit rule for ${pattern.pattern}`}>
      <button
        type="button"
        onClick={open}
        aria-label={`Edit rule for ${pattern.pattern}`}
        className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition hover:bg-line/50 hover:text-ink focus-visible:bg-line/50 focus-visible:text-ink focus-visible:ring-[3px] focus-visible:ring-ring/60"
      >
        <PencilIcon className="size-4" aria-hidden="true" />
      </button>
    </IconTooltip>
  )

  /**
   * The rule editor for one pattern (issue #372, #410). Opened from the
   * pencil trigger; the modal starts from the pattern's effective rule,
   * empty when none exists yet.
   */
  const renderRuleEditor = (pattern: SpellingPattern, rule: string | undefined) => {
    if (!onSaveRule) return null
    return (
      <PatternRuleEditor
        patternId={pattern.id}
        patternText={pattern.pattern}
        initialRule={rule ?? ''}
        shared={classRules?.[pattern.pattern] !== undefined}
        className={className ?? null}
        onSave={(next) => onSaveRule(pattern.id, pattern.pattern, next)}
        trigger={ruleEditorTrigger(pattern)}
      />
    )
  }

  /**
   * The rule under a column header (issue #263). The classroom's rule wins
   * over the pattern's unscoped rule when both exist. Rendered larger than
   * before so it reads from the back of the room. On the present chart the
   * callout also carries a pencil icon at its right side that opens the
   * rule editor modal (issue #372); the modal reuses the list page's
   * PatternRuleEditor.
   */
  const renderRuleDisplay = (pattern: SpellingPattern) => {
    if (isPrint) return null
    const rule = effectiveRule(pattern)
    const isClassRule = classRules?.[pattern.pattern] !== undefined
    if (!rule) {
      // Design audit finding 8 supersedes the visible empty placeholder
      // (issues #370/#411): no "No rule yet" box on the projector. The
      // pencil that adds a rule from here (issue #410) moves to the column
      // header buttons. When a sibling column shows a rule, reserve the
      // filled slot's height invisibly (label row plus one rule line plus
      // padding) so the word chips stay level across columns.
      if (!anyRule) return null
      return (
        <AnimatedRuleSlot show={showRules}>
          <div aria-hidden="true" data-testid="rule-slot-reserved" className="mt-3 h-[88px]" />
        </AnimatedRuleSlot>
      )
    }
    const content = (
      <figure className="mt-3 border-l-4 border-sun bg-sun/15 px-3 py-2 text-left">
        <figcaption className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
          <span>{isClassRule ? 'Our class figured out:' : 'The rule:'}</span>
          {renderRuleEditor(pattern, rule)}
        </figcaption>
        <blockquote className="text-lg font-bold leading-snug text-ink">{rule}</blockquote>
      </figure>
    )
    // Issue #374: the slot smoothly animates in and out when the eye toggle
    // flips; after the exit transition it leaves the DOM entirely.
    return <AnimatedRuleSlot show={showRules}>{content}</AnimatedRuleSlot>
  }

  /** Lock toggle for an unlocked column header (locked columns render a placeholder instead). */
  const renderLockToggle = (pattern: SpellingPattern) => {
    if (!onToggleLock || isPrint) return null
    return (
      <IconTooltip label={`Lock pattern ${pattern.pattern}`}>
        <button
          type="button"
          onClick={() => onToggleLock(pattern.id)}
          aria-pressed={false}
          aria-label={`Lock pattern ${pattern.pattern}`}
          className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition hover:bg-line/50 hover:text-ink focus-visible:bg-line/50 focus-visible:text-ink focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <LockIcon className="size-6" aria-hidden="true" />
        </button>
      </IconTooltip>
    )
  }

  /**
   * Show/hide toggle for the pattern's frequency row (issue #510). Present
   * variant only, next to the lock toggle; the printed poster hides all
   * buttons. Follows the app's show/hide idiom (eye icons, aria-pressed,
   * like RulesVisibilityToggle) in the column header's 44px round-button
   * style. Always visible while the row itself is hidden, so the teacher
   * can turn the row back on.
   */
  const renderFrequencyToggle = (pattern: SpellingPattern) => {
    if (!onToggleFrequency || isPrint) return null
    const shown = pattern.showFrequency === true
    return (
      <IconTooltip label={`${shown ? 'Hide' : 'Show'} frequency for pattern ${pattern.pattern}`}>
        <button
          type="button"
          onClick={() => onToggleFrequency(pattern.id)}
          aria-pressed={shown}
          aria-label={`${shown ? 'Hide' : 'Show'} frequency for pattern ${pattern.pattern}`}
          className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition hover:bg-line/50 hover:text-ink focus-visible:bg-line/50 focus-visible:text-ink focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          {shown ? (
            <EyeIcon className="size-5" aria-hidden="true" />
          ) : (
            <EyeOffIcon className="size-5" aria-hidden="true" />
          )}
        </button>
      </IconTooltip>
    )
  }

  /**
   * Subtle play button opening the pattern's song videos (issue #401).
   * Present variant only, next to the lock toggle; the printed poster
   * hides all buttons.
   */
  const renderVideoButton = (pattern: SpellingPattern) => {
    if (!onSaveVideos || isPrint) return null
    return (
      <IconTooltip label={`Song videos for pattern ${pattern.pattern}`}>
        <button
          type="button"
          onClick={() => {
            setVideoPatternId(pattern.id)
            setVideoSaveError(null)
          }}
          aria-label={`Song videos for pattern ${pattern.pattern}`}
          className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition hover:bg-line/50 hover:text-ink focus-visible:bg-line/50 focus-visible:text-ink focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <PlayIcon className="size-5" aria-hidden="true" />
        </button>
      </IconTooltip>
    )
  }

  const renderColumn = (pattern: SpellingPattern) => {
    const border = SOUND_TYPE_BORDER[getSoundType(pattern.pattern)]
    // Issue #548: no frequency means no power bar anywhere in the column.
    const level = pattern.frequency === undefined ? undefined : FREQUENCY_LEVEL[pattern.frequency]
    // A locked pattern keeps its equal-width column footprint (no layout
    // reflow when toggling) but hides its name and words behind a placeholder.
    if (pattern.isLocked) {
      return (
        <section
          key={pattern.id}
          aria-label="Locked pattern"
          className={cn('min-w-0 rounded-2xl border-[3px] bg-card p-5', border)}
          style={columnStyle}
        >
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-center">
            <LockIcon className="size-10 text-muted-foreground" aria-hidden="true" />
            <p className="text-2xl font-extrabold text-muted-foreground">Locked</p>
            {onToggleLock && (
              <button
                type="button"
                onClick={() => onToggleLock(pattern.id)}
                aria-pressed={true}
                aria-label={`Unlock pattern ${pattern.pattern}`}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-line px-4 py-1.5 text-[15px] font-bold text-muted-foreground outline-none transition hover:border-sky-deep hover:text-sky-ink focus-visible:border-sky-deep focus-visible:text-sky-ink focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <LockOpenIcon className="size-5" aria-hidden="true" />
                Unlock
              </button>
            )}
          </div>
        </section>
      )
    }
    return (
      <section
        key={pattern.id}
        aria-label={pattern.pattern ? `Pattern ${pattern.pattern}` : 'Untitled pattern'}
        className={cn('min-w-0 rounded-2xl border-[3px] bg-card p-5', border)}
        style={columnStyle}
      >
        <div className="mb-4 text-center">
          {isPrint ? (
            pattern.keywordImage ? (
              <img
                src={pattern.keywordImage}
                alt={`Keyword image for pattern ${pattern.pattern}`}
                className="mx-auto mb-2 block size-12 rounded-xl object-cover"
              />
            ) : (
              pattern.keywordEmoji && (
                <span
                  role="img"
                  aria-label={`Keyword image for pattern ${pattern.pattern}`}
                  className="mb-2 block text-5xl leading-none"
                >
                  {pattern.keywordEmoji}
                </span>
              )
            )
          ) : hasKeywordVisual ? (
            // Issue #420: the visual row is conditional, so a column with a
            // keyword image or emoji sat 56px lower than columns without
            // one, pushing its rule callout out of line. Every column
            // reserves the same h-12 slot (the image and emoji are both
            // 48px tall) so the rule boxes below share a top edge.
            <div data-testid="keyword-visual-slot" className="mb-2 flex h-12 items-center justify-center">
              {pattern.keywordImage ? (
                <img
                  src={pattern.keywordImage}
                  alt={`Keyword image for pattern ${pattern.pattern}`}
                  className="block size-12 rounded-xl object-cover"
                />
              ) : pattern.keywordEmoji ? (
                <span
                  role="img"
                  aria-label={`Keyword image for pattern ${pattern.pattern}`}
                  className="block text-5xl leading-none"
                >
                  {pattern.keywordEmoji}
                </span>
              ) : null}
            </div>
          ) : null}
          {/* Issue #508: the lock and play buttons used to share the pattern's
              row, crowding the header. They now sit on their own row under
              the pattern so it has breathing room. The row keeps a fixed
              44px slot whenever header actions exist (issue #420 convention:
              conditional elements above aligned content reserve a fixed slot
              so the rule callouts below stay level), and renders nothing
              when there are no actions so no dead space appears (the print
              poster shows no buttons). Issue #510's frequency eye toggle
              shares the same row. */}
          <div className="flex flex-col items-center">
            <h2 className={cn('text-2xl font-extrabold', pattern.pattern ? 'text-ink' : 'text-muted-foreground')}>
              {pattern.pattern || 'Untitled pattern'}
            </h2>
            {(onToggleLock != null ||
              onSaveVideos != null ||
              onToggleFrequency != null ||
              (onSaveRule != null && !effectiveRule(pattern))) &&
              !isPrint && (
                <div
                  data-testid="pattern-header-buttons"
                  className="mt-1 flex min-h-[44px] items-center justify-center gap-2"
                >
                  {renderLockToggle(pattern)}
                  {renderFrequencyToggle(pattern)}
                  {renderVideoButton(pattern)}
                  {/* Design audit finding 8: with no empty rule box to hold
                      it, the add-a-rule pencil (issue #410) sits with the
                      other header buttons. A pattern with a rule keeps its
                      pencil in the rule callout instead. */}
                  {!effectiveRule(pattern) && renderRuleEditor(pattern, undefined)}
                </div>
              )}
          </div>
          {/* Issue #379: the pattern's target sound always reads under the
              pattern name. Present-mode projector size keeps it subtle but
              readable from the back of the room. The print poster keeps its
              existing layout (see issue #402). Issue #420: min-h reserves
              one text-lg line even when the sound is empty, so the rule
              callout below stays level with the other columns. */}
          {!isPrint && (
            <p className="mt-1 min-h-[1.75rem] text-lg font-semibold text-muted-foreground">{pattern.sound}</p>
          )}
          {/* Issue #510: the frequency row is off by default and toggled per
              pattern. When hidden on the present chart it keeps its space
              (invisible) so toggling never shifts the column layout. The
              print poster has no toggle, so it omits the hidden row entirely
              instead of reserving blank space. */}
          {level !== undefined && (!isPrint || pattern.showFrequency === true) && (
            <div
              data-testid="frequency-row"
              className={cn(
                'mt-2 flex items-center justify-center gap-2',
                pattern.showFrequency !== true && 'invisible'
              )}
              aria-hidden={pattern.showFrequency !== true || undefined}
            >
              <PowerBar level={level} filledClassName="bg-ink" />
              <span className="text-sm font-bold text-muted-foreground">{FREQUENCY_LABELS[level]}</span>
            </div>
          )}
          {renderRuleDisplay(pattern)}
        </div>
        {/* Issue #488: words are compact chips in a responsive grid instead
            of full-width cards, so more patterns stay visible at once.
            Issue #507: the grid is always 2-up. A 3-up grid squeezed the
            chips to ~101px when three pattern columns shared a ~1200px
            viewport, and break-words wrapped "train" into "trai"+"n". Two
            roomy columns keep every word whole and every row even. */}
        <ul className="grid grid-cols-2 gap-2">
          {pattern.words.map((word) => renderWordChip(word, pattern, `${pattern.id}-${word}`))}
        </ul>
      </section>
    )
  }

  /**
   * Renders a word with its spelling-pattern letters underlined for the
   * present chart (issue #264), using the same ranges and sound-type colors
   * as the sort page. Returns the plain word when the pattern does not
   * occur in it.
   */
  const renderUnderlinedWord = (word: string, pattern: SpellingPattern): ReactNode => {
    const underlineRanges = getPatternUnderlineRanges(word, pattern.pattern)
    if (underlineRanges.length === 0) return word
    const soundType = getSoundType(pattern.pattern)
    const underlineColor = SOUND_TYPE_UNDERLINE_COLOR[soundType]
    const parts: ReactNode[] = []
    let lastIndex = 0
    underlineRanges.forEach((range, i) => {
      if (range.start > lastIndex) {
        parts.push(<span key={`t${i}`}>{word.slice(lastIndex, range.start)}</span>)
      }
      parts.push(
        <span
          key={`u${i}`}
          style={{
            // text-decoration paints the underline without changing the
            // box: border-bottom + padding-bottom made underlined segments
            // taller than plain ones, shifting the word up and breaking
            // letter alignment inside the word chip.
            textDecorationLine: 'underline',
            textDecorationColor: underlineColor,
            textDecorationThickness: '4px',
            textUnderlineOffset: '4px',
            textDecorationSkipInk: 'none',
          }}
        >
          {word.slice(range.start, range.end)}
        </span>
      )
      lastIndex = range.end
    })
    if (lastIndex < word.length) {
      parts.push(<span key="t-end">{word.slice(lastIndex)}</span>)
    }
    return <>{parts}</>
  }

  /**
   * Renders one word as a compact chip (issue #488). The whole chip is the
   * audio tap target: no separate speaker button per word. The speaker
   * icon is a visible affordance that the chip is tappable. Present-mode
   * chips run larger than the 44px minimum for arm's-length tapping on
   * the projector. The printed poster keeps its existing plain-text rows.
   */
  const renderWordChip = (word: string, pattern: SpellingPattern, key: string) => {
    // The printed poster is not interactive: words are plain text, no tap
    // target at all.
    if (isPrint) {
      return (
        <li
          key={key}
          className="flex min-h-[58px] items-center justify-center rounded-[14px] border-2 border-line bg-card px-4 py-2 text-center text-[22px] font-bold text-ink"
        >
          {word}
        </li>
      )
    }
    return (
      <li key={key} className="min-w-0">
        <button
          type="button"
          onClick={() => speak(word)}
          aria-label={`Hear the word ${word}`}
          // Issue #507: words must stay whole inside their chips. The old
          // break-words (from issue #415) wrapped "train" into "trai"+"n"
          // once the grid tracks shrank, breaking the grid into uneven rows.
          // whitespace-nowrap keeps one word per line; min-w-0 still lets the
          // grid item shrink inside its track for grid blowout protection.
          // Two roomy columns (see the grid above) give real spelling words
          // the width they need, so nothing spills past the chip edge.
          className="flex min-h-[56px] w-full min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-line bg-card px-3 py-2 text-[22px] font-bold whitespace-nowrap text-ink outline-none transition-colors hover:border-sky-deep hover:bg-sky-soft focus-visible:border-sky-deep focus-visible:bg-sky-soft focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <Volume2Icon className="size-5 shrink-0 text-sky-deep" aria-hidden="true" />
          <span className="min-w-0">{showUnderlines ? renderUnderlinedWord(word, pattern) : word}</span>
        </button>
      </li>
    )
  }

  return (
    <div className={cn('force-light w-full rounded-[20px] bg-background p-6 sm:p-10', isPrint && 'print-chart')}>
      <div className="mb-8 text-center">
        {titleHeading ? (
          <h1 className="text-[30px] font-extrabold text-ink">{list.name || 'Untitled list'}</h1>
        ) : (
          <p className="text-[30px] font-extrabold text-ink">{list.name || 'Untitled list'}</p>
        )}
        {ordersByFrequency && (
          <p className="mt-1 text-sm font-semibold text-muted-foreground">Most common spelling first</p>
        )}
      </div>

      {columns.length === 0 ? (
        isPrint && list.patterns.length > 0 ? (
          <p className="py-12 text-center text-xl text-muted-foreground">
            All patterns are locked, so there is nothing to print. Unlock a pattern in present mode first.
          </p>
        ) : (
          <p className="py-12 text-center text-xl text-muted-foreground">
            No patterns in this list yet. Add patterns from My Spelling Lists first.
          </p>
        )
      ) : (
        <>
          {allLocked && (
            <p className="mb-6 text-center text-xl font-bold text-ink">
              All patterns are locked. Unlock a pattern to begin.
            </p>
          )}
          <div
            className={cn(
              'gap-6',
              // Present: at most 3 columns per row, wrapping to the next row.
              // Track widths are capped and the grid is centered (see
              // presentTracks above), so one or two patterns render at the
              // same size as a full three-column row instead of stretching.
              // Print keeps the old uncapped flex row so the poster layout is
              // unchanged (the print stylesheet forces side-by-side columns).
              isPrint
                ? 'flex flex-col lg:flex-row lg:items-stretch'
                : cn('mx-auto grid w-full max-w-[1400px] grid-cols-1 justify-center', presentTracks)
            )}
            data-chart-columns
          >
            {columns.map((pattern) => renderColumn(pattern))}
          </div>
        </>
      )}

      {!isPrint && onSaveVideos && videoPattern && (
        <PatternVideoModal
          title={`Song videos for pattern ${videoPattern.pattern}`}
          videos={videoPattern.videos ?? []}
          onChange={(videos) => {
            setVideoSaveError(null)
            // The modal applies edits immediately, so a rejected save would
            // otherwise revert silently behind it. Surface the failure
            // inside the modal; the rejection is handled here.
            onSaveVideos(videoPattern.id, videos).catch(() =>
              setVideoSaveError('Could not save the videos. Check your connection and try again.')
            )
          }}
          suggestionPattern={videoPattern.pattern}
          saveError={videoSaveError}
          blockedVideoIds={[...blockedVideoIds]}
          onHideVideo={userId ? (video) => void blockVideo(video) : undefined}
          onClose={() => setVideoPatternId(null)}
        />
      )}
    </div>
  )
}
