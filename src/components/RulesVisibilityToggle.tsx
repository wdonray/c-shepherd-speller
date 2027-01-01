'use client'

import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { IconTooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

interface RulesVisibilityToggleProps {
  /** Whether the rule display is currently shown. The parent owns this state. */
  showRules: boolean
  onToggle: () => void
  /**
   * Show a visible text label next to the icon (the present toolbar, where
   * an unlabeled eye is a guess). Default icon-only for compact rows that
   * already carry their own label.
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
 * Show/hide toggle for the rule display: the rule cards under the Sort page
 * column headers and the rule badges on the Present chart (issue #310).
 * Default shown; the parent owns the state and passes it down to the display
 * it controls. Follows the app's icon-button toggle pattern (aria-pressed).
 */
export default function RulesVisibilityToggle({
  showRules,
  onToggle,
  showLabel = false,
  showTooltip = true,
}: RulesVisibilityToggleProps) {
  const button = (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={showRules}
      aria-label="Show rules"
      className={cn(
        'flex cursor-pointer items-center gap-1.5 rounded-full text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:bg-card focus-visible:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60',
        showLabel ? 'h-9 px-3 text-sm font-bold' : 'p-2'
      )}
    >
      {showRules ? (
        <EyeIcon className="size-5" aria-hidden="true" />
      ) : (
        <EyeOffIcon className="size-5" aria-hidden="true" />
      )}
      {showLabel && <span>Rules</span>}
    </button>
  )
  return showTooltip ? <IconTooltip label={showRules ? 'Hide rules' : 'Show rules'}>{button}</IconTooltip> : button
}
