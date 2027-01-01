import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import BackBreadcrumb from '@/components/BackBreadcrumb'
import ReportPageName from '@/components/report-page-name'
import PatternChartDisplay from '@/components/PatternChartDisplay'
import PrebuiltBadge from '@/components/PrebuiltBadge'
import PrebuiltWeekActions from '@/components/PrebuiltWeekActions'
import { getPrebuiltWeek, prebuiltGradeLabel, prebuiltWeekToWordList, UFLI_DISCLAIMER } from '@/lib/prebuilt-lists'
import { countLabel } from '@/lib/plural'

export const metadata: Metadata = {
  title: 'Ready-made spelling list preview | PatternSpell',
  description: 'Preview a ready-made spelling pattern list before you copy it to your lists.',
}

/**
 * Read-only preview of one prebuilt week (issue #463). The chart renders in
 * present mode with no edit callbacks, so there are no lock toggles, rule
 * editors, or video buttons. Copy and pull-patterns actions live in
 * PrebuiltWeekActions; present/practice land in a later phase.
 */
export default async function PrebuiltWeekPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const week = getPrebuiltWeek(id)
  if (!week) notFound()

  const list = prebuiltWeekToWordList(week)
  const totalWords = week.patterns.reduce((sum, p) => sum + p.words.length, 0)

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <ReportPageName name={week.title} />
      <BackBreadcrumb href="/lists" label="My Spelling Lists" />
      <div className="mt-2 space-y-1">
        {/* No page title here: the chart title below is the only title
            (and the page h1), so the week name never prints twice. */}
        <PrebuiltBadge />
        <p className="text-[15px] text-muted-foreground">
          {prebuiltGradeLabel(week.grade)}: {countLabel(week.patterns.length, 'pattern')},{' '}
          {countLabel(totalWords, 'word')}.{week.lessons ? ` UFLI ${week.lessons}.` : ''} This preview is just for
          looking. Copy it to your lists to edit it.
        </p>
        {week.set === 'ufli' && <p className="text-sm text-muted-foreground">{UFLI_DISCLAIMER}</p>}
      </div>
      <div className="mt-4">
        <PrebuiltWeekActions week={week} />
      </div>
      <div className="mt-6">
        <PatternChartDisplay list={list} variant="present" titleHeading />
      </div>
    </div>
  )
}
