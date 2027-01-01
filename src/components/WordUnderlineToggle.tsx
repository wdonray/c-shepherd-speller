'use client'

import { UnderlineIcon } from 'lucide-react'
import { IconTooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface WordUnderlineToggleProps {
  /** Whether word underlines are currently shown. The parent owns this state. */
  showUnderlines: boolean
  onToggle: () => void
  /**
   * Show a visible text label next to the icon (the present toolbar, where
   * an unlabeled underline glyph is a guess). Default icon-only for compact
   * rows that already carry their own label.
   */
  showLabel?: boolean
  /**
   * Set false where a surrounding surface already labels the toggle and
   * owns Escape (the mobile chart options sheet: a tooltip there would
   * eat the first Escape meant to close the sheet).
   */
  showTooltip?: boolean
}

/**
 * Show/hide toggle for word underlines on the Present pattern chart
 * (issue #264): underlining the spelling-pattern letters inside each word
 * card. Default hidden; the parent owns the state and passes it to the
 * chart. Follows the app's icon-button toggle pattern (aria-pressed).
 */
export default function WordUnderlineToggle({
  showUnderlines,
  onToggle,
  showLabel = false,
  showTooltip = true,
}: WordUnderlineToggleProps) {
  const button = (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={showUnderlines}
      aria-label="Show word underlines"
      className={cn(
        'flex cursor-pointer items-center gap-1.5 rounded-full text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:bg-card focus-visible:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60',
        showLabel ? 'h-9 px-3 text-sm font-bold' : 'p-2'
      )}
    >
      <UnderlineIcon className="size-5" aria-hidden="true" />
      {showLabel && <span>Underlines</span>}
    </button>
  )
  return showTooltip ? (
    <IconTooltip label={showUnderlines ? 'Hide word underlines' : 'Show word underlines'}>{button}</IconTooltip>
  ) : (
    button
  )
}
