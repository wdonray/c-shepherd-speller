# Design audit, January 1, 2027

A full design audit of PatternSpell (landing, auth, dashboard, lists,
editor, present, practice, worksheets, print, profile, videos, feedback,
analytics) produced 27 findings. All 27 were implemented on
`feat/design-audit-fixes` in four phases, approved by Donray on
January 1, 2027. This file records what was decided and done so the
progress cannot quietly revert. Where a decision looks odd later, check
here before undoing it.

## Locked rules the audit worked under

- The pattern chart shows all words at once. It is never a tree.
- Desktop uses two-column grids; mobile stacks.
- Print preview is paper: what the preview shows is what prints.
- Plain classroom copy. No em dashes in user copy. "Free" is present
  tense only, never "always free".
- Zero layout shift: reserved geometry, no pop-in.
- Scope copy is settled: elementary (K-5), "Free for elementary
  teachers", and the word is "tool", not "toolkit".

## Findings 1-7 (Phase 1): dashboard, print, SEO page, scope

- **Dashboard simplification.** The dashboard had competing primary
  actions and a full song-video spotlight section. It now has one
  primary action (New list) and an empty state whose only call to
  action is creating the first list. The empty state no longer
  references removed features. **Override (Donray, Jan 1, 2027):** the
  audit demoted song videos to one quiet link to /videos; Donray
  reviewed the change and said "I like the videos on the home screen,"
  so the spotlight section (search, three featured cards, browse-all
  link) was restored below the lists. Videos stay on the home screen;
  do not re-demote them without his say-so.
- **Print poster toolbar.** The print route gained a screen-only Back
  and Print toolbar, so a teacher landing on the poster can get out or
  print without hunting. It never appears on paper.
- **SEO word-list page.** The public UFLI lesson page now carries the
  landing header (it previously floated without site chrome) and the
  copy no longer repeats the same words for search engines.
- **One scope and free statement.** Copy disagreed with itself: "K-3"
  in some places, "elementary" in others, "toolkit" vs "tool", "Free
  for everyone", "Free for teachers 18 and older". Settled once,
  everywhere (landing, sign-in, metadata, privacy, email templates,
  outreach doc): elementary K-5, "Free for elementary teachers", "tool".
  The footer scope line became "Made for elementary classrooms."

## Findings 8-11 (Phase 2): present chart, editor, list cards

- **8. Empty rule box and frequency order.** The present chart no longer
  renders an empty "No rule yet" box (print already hid it); the
  add-a-rule pencil moved to the column header, and an empty column
  beside a filled one reserves the slot height invisibly so word chips
  stay level. Column order stays most-common-first. That order is
  deliberate since issue #98 because it teaches which spelling to try
  first, so it was **labeled, not changed**: the chart says "Most common
  spelling first" under the title whenever frequencies differ, so the
  reordering is never silent.
- **9. Editor pattern cards.** Pattern, sound, words, and frequency stay
  visible; rule, keyword image, song videos, delete, and lock moved
  behind a keyboard-accessible "More details" disclosure with a summary
  line, so anything already set stays visible while collapsed. The
  floating save pill became a persistent Saved/Saving/Unsaved line in a
  reserved row under the list title. A Present button joined Worksheets
  in the editor header. Stale "wider columns" copy was corrected in the
  editor and help dialog: columns are equal width, most common first.
- **10. Card Delete demoted.** The filled red Delete button on list
  cards no longer competes with Edit. It is a quiet text action at the
  end of the action row, named for its list for screen readers. The
  confirm dialog still guards the actual delete.
- **11. Ready-made cards preview words.** Ready-made list cards show the
  first six words with an "and N more" tail, so a teacher can see what a
  week teaches without opening it. Whole-card link cards no longer
  render an empty action row at their foot, and they signal
  clickability with an accent hover border plus the focus outline.

## Findings 12-18 (Phase 3): header, contrast, controls, auth

- **12. Header nav state.** The filled nav state now follows the current
  section (lists, present, videos) instead of sitting on one item.
- **13. Contrast tokens.** Three token pairs failed WCAG floors and were
  fixed at the token level, with a contrast guard test
  (`src/app/globals.contrast.test.ts`) computing ratios from
  globals.css so a palette tweak cannot silently drop below the floor:
  - `--sun-ink` on `--sun-soft`: #a06800 (4.24:1) to #8a5a00 (5.36:1),
    clearing 4.5:1 for text.
  - Dark-mode `--on-coral`: white on the brightened dark coral failed;
    now #33150c, clearing 4.5:1.
  - Input borders got their own `--input-border` token (light #a3805a,
    3.44:1 on paper and 3.63:1 on card; dark #8f7f66), clearing the
    3:1 field-boundary floor (WCAG 1.4.11) instead of reusing the
    decorative `--line`.
- **14. Shared Select.** The videos pattern-group picker and the
  classroom picker used bare native selects with no visible chevron.
  Both now use the shared Select component with a chevron.
- **15. Feedback screenshot upload.** The file input is styled like the
  rest of the form, and the page explains the screenshot once instead
  of twice.
- **16. Videos: Hide demoted, titles cleaned.** Hide on song-video
  cards is a quiet action, not a peer of Play. Curated display titles
  were cleaned of YouTube SEO tails and emoji, for example "Silent E |
  Phonics Song for Kids | Jack Hartmann" became "Silent E", and "When
  Two Vowels Go Walking | Jack Hartmann Vowel Teams Song | Vowels Song"
  became "When Two Vowels Go Walking (Vowel Teams)". The verbatim
  YouTube titles stay in the bank data for verification; only the
  display titles changed.
- **17. Icon tooltips and labeled present toolbar.** Icon-only controls
  got consistent tooltips, and the present toolbar controls carry text
  labels so their meaning does not depend on guessing an icon.
- **18. Inline auth field errors.** Email auth forms (sign in, sign up,
  forgot/reset password) show field errors inline under the field, in
  reserved geometry, so an error appearing never shifts the form.

## Findings 19-27 (Phase 4): type, grammar, chrome, docs

- **19. One type scale: 13px caption / 15px body / 17px lead.**
  `text-[14px]` body copy moved to 15px, `text-[16px]` bold labels to
  17px, and 11/12px captions to 13px across the app. Deliberate
  exceptions stay: present/sort projector sizes (word chips, sort
  buttons), print point sizes on worksheets, display headings above the
  lead size, and the landing page, which was already consolidated on
  December 22, 2026 and was not churned.
- **20. Grammar and jargon.** Counts pluralize everywhere ("1 pattern",
  "1 list") through the shared `countLabel` helper in
  `src/lib/plural.ts`; sites that already pluralized by hand were left
  correct as they were. "Review queue" became classroom wording
  ("review missed words together") in the dashboard steps, the help
  dialog, and the practice picker. "Read-only preview" became plain
  wording on the prebuilt preview: "This preview is just for looking.
  Copy it to your lists to edit it."
- **21. Duplicate titles removed.** Present mode and the prebuilt
  preview printed the list name twice: once in the toolbar/page header
  and once as the chart title. The chart title is now the only title
  and renders as the page h1 there (`titleHeading` on
  PatternChartDisplay). Print and the landing sample chart keep a plain
  paragraph title because their pages carry their own heading.
- **22. Presenting tips shortened to one line.** "Go fullscreen for the
  biggest chart. Lock a pattern to reveal it when you are ready." The
  sort and print controls explain themselves; the callout no longer
  teaches the whole toolbar.
- **23. One optional convention.** Optional fields say "(optional)" in
  the label text, everywhere. The profile page dropped its five
  repeated "Optional" pills (and the reserved badge row that kept Full
  name aligned), and the editor grade level gained the "(optional)" it
  was missing.
- **24. One footer, one naming.** LandingFooter was deleted. The
  landing page, the public word-list pages, and the signed-in app all
  render the same Footer: PatternMark, "PatternSpell. Made for
  elementary classrooms.", and one set of labels, Privacy Policy and
  Terms of Service (never the short forms), plus donray.dev, LinkedIn,
  and Buy me a coffee. Footer links carry a visible focus ring.
- **25. Skip-to-content link.** SiteChrome renders "Skip to content" as
  the first focusable element on app, landing, auth, and print routes
  alike: screen-reader-only until keyboard focus, hidden in print,
  targeting the single main landmark, which carries
  `id="main-content"` and `tabIndex={-1}` in every chrome branch.
  Nested `<main>` elements (landing, word-list page, present mode)
  became divs so there is exactly one main landmark per page.
- **26. Analytics hidden from teachers.** There is no owner role in the
  app, so the simplest correct gate is navigation: the Analytics link
  was removed from both Header menus (desktop account menu and mobile
  sheet). The page stays reachable by direct URL for the owner and
  still requires sign-in. Builder language ("isn't configured on this
  build") became "Usage numbers are not available right now. Check back
  soon."
- **27. Bombadil README corrected.** It claimed the Bombadil job "is
  not a required check". Donray made Bombadil a required check on
  January 1, 2027; the README now says so. Do not weaken it back.

## Strengths: do not change

These were working before the audit and are load-bearing. The audit
deliberately left them alone:

- **The pattern chart itself.** All words at once, equal-width columns,
  most common spelling first (labeled, finding 8), large projector
  type, light even in dark mode so it reads from the back of the room.
- **Zero layout shift discipline.** Reserved header slot, reserved
  status rows, skeleton only when geometry is known, spinner otherwise.
  Several findings (9, 18, 25) extended this; none traded it away.
- **Print fidelity.** Print preview is paper, worksheet pages are
  explicit DOM wrappers, the poster prints clean with chrome hidden in
  print CSS only.
- **Plain classroom copy.** Teacher words over builder words, no em
  dashes, "free" in the present tense, one scope statement.
- **Confirm-before-destroy.** Demoting Delete (finding 10) changed its
  weight, not its guard: the confirm dialog still names what will be
  lost, with pluralized counts.
- **Frequency order as teaching.** The column order is pedagogy, not
  sorting convenience (issue #98). Label it; do not "fix" it.
