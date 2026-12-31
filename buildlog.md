# Build Log — Stream Maintainer 2027

## 2026-12-29 — Bucket List form fix (selects + date picker on phones)
- Owner reported on the Vercel deployment that the Priority and Status
  dropdowns in the Bucket List form did nothing when tapped, and the Target
  Date picker did not open on smaller devices. The controlled-select state
  logic and option values checked out against the types, so the failure was
  the native OS picker interaction on the owner's phone/browser.
- Fix: replaced both native `<select>` elements with tap-friendly option
  chips (radio buttons, 44px on phones) writing the exact same state values
  (`must_have/important/optional/future`, buying/general status sets), and
  gave the Target Date field an explicit calendar button that calls
  `showPicker()` (focus fallback). Form footer buttons are now full-width
  48px on phones. No data-model or save-logic changes.
- QA: build passes, 19/19 tests pass. Phone-size browser test (throwaway
  profile): tapped Future + Saving chips (aria-checked confirmed), set title
  "Verification chair" and date 2027-06-15, saved — IndexedDB record read
  back as `{ priority: 'future', status: 'saving', targetDate: '2027-06-15' }`.

## 2026-12-28 — Follow-up fixes (owner browser comments)
- Removed the tree logo from the phone menu drawer header (owner: "remove this
  logo"); the phone header already shows only the streak count chip. Sidebar
  brand logo, loading screen and favicon unchanged.
- Removed the Journal page entirely (route, nav item, dashboard tile, page
  file deleted). Existing journal entries in IndexedDB/backup format are
  untouched and simply no longer have a UI.
- Calendar month view redesigned for phones (owner: "still not good, redesign"):
  clean circle dates (filled purple for the active day), one coloured dot per
  day type plus a purple dot when tasks exist, no per-cell pencil/labels, and
  a dot legend under the grid. Holiday/leave marking on phones moved into the
  Daily Planner via a "Mark holiday / leave" button that opens the existing
  calendar override dialog for that date (`/calendar?day=YYYY-MM-DD`, handled
  in `CalendarPage`). Laptop month view keeps full pill badges + edit buttons.
- QA: build passes, 19/19 tests pass; phone screenshots verified for menu
  (no logo, no Journal), redesigned calendar month (Jan 30 amber Working-Sat
  dot, Jan 1 teal holiday dot, legend visible) and planner header button.

## 2026-12-28 — Gamified Streak Growth System + calendar/dashboard fixes

### Decisions taken by the owner (asked before implementing)
- **Streak day rule:** a day counts when the Daily Planner Main Priority is set
  AND at least one Top-3 task is completed that day. Derived from existing
  records (`dailyPlans` + `tasks`) — no separate tracking table, no
  double-counting (one record per date by construction).
- **Saturday rule:** odd Saturdays working (1st, 3rd, 5th); 2nd & 4th leave.
  2027 counts: 28 working / 24 leave (Jan 30 = Working Saturday).
  `DEFAULT_SETTINGS.workingSaturdays` changed to `[1, 3, 5]`; existing installs
  still exactly on the old default `[1, 3]` are migrated once
  (`applySaturdayRuleMigration`, localStorage flag `sm2027-saturday-odd-rule-v1`
  so a later manual change in Settings is never flipped again).
- **Govt holidays:** Central Govt 2027 gazetted list merged with Tamil Nadu
  Govt list (G.O. (Ms.) No. 613, 6 Oct 2026) — 27 unique dates in
  `src/database/govtHolidays2027.ts`. Same-festival 1-day differences
  (Muharram, Deepavali) use the Tamil Nadu date; moon-sighting festivals are
  labelled "tentative". Seeded once as calendar overrides labelled
  "(Govt Holiday…)"; dates the user already overrode are untouched, and
  deletions are not resurrected (localStorage flag).

### Streak system
- New `src/services/streakService.ts`: `getCompletedDayDates`,
  `computeStreak` (current/longest/total/last-completed, today-or-yesterday
  anchoring, preview-future anchoring for 2027 planning), 6 tree stages
  (Seed 0–1, Sprout 2–6, Young Plant 7–14, Growing Tree 15–29, Mature Tree
  30–59, Flourishing Tree 60+) and milestones at 1/3/7/15/30/60/100 days.
- New `src/components/ui/StreakTreeArt.tsx`: deterministic SVG tree per stage,
  progressive leaves/fruit by in-stage progress, gentle sway + milestone glow
  (disabled under `prefers-reduced-motion`).
- New page `/streak-tree` (`StreakTreePage.tsx`): large tree, current streak,
  stage + progress to next stage, longest streak, last completed date,
  milestone list (unlocked by longest streak), month history calendar
  (completed / today / missed / upcoming + legend).
- Streak shown on Dashboard widget (mini tree, flame count, longest, stage
  progress), phone header flame chip next to the tree logo (left of the
  dark/light button), and laptop sidebar brand line.
- Header tree logo moved to immediately left of the dark/light icon on phones.

### Dashboard, Schedule page, Planner, Calendar
- Dashboard is now quick-access only: date banner, 4 big actions, streak
  widget, Top-3 + habit quick-log, and a "Quick access" tile grid for every
  section. Removed: Today's Schedule section, Monthly Mission/Goals/Bucket
  detail cards, Career/Exam and Finance/Freelance overview cards, and the
  pinned-rule strip.
- New `/schedule` page: today's hour-by-hour blocks, load day-type routine,
  mark blocks done, link to Daily Planner to edit (full block editing on this
  page is future work, as requested).
- Bug fix — dashboard habit tap: it wrote `value: 1` for minute-based habits
  (target 30), so they could never show done, and screen-time (max_limit)
  could never switch off. Tap now writes values satisfying the existing
  `isEntryCompleted` rules (boolean 1; ≥ target for minutes/count;
  ≤ target for max_limit; off clears value to null).
- Planner "Daily Tracking & Reflection": the six numeric inputs restyled as
  premium boxed cards (icon chip + label + unit + large centred input),
  2 columns on phones, 3 on laptop. Same fields/handlers, presentation only.
- Calendar: summary strip compacted on phones (3-column mini cards) with an
  added "Govt Holidays" count (holiday overrides the user added are shown
  separately as "Your Holidays"); month cells on phones use short coloured
  labels (full holiday names overflow a 41px cell) and slightly shorter rows.

### QA
- `npm run build` passes; `npm test` — 19/19 pass (9 new: streak rule,
  duplicate prevention, missed-day reset with longest preserved, preview
  anchoring, stage thresholds, odd-Saturday counts, holiday list integrity).
- `npm run lint` — only the pre-existing warning patterns (React hooks deps).
- Browser-verified (headless Chrome, throwaway profile seeded with 7 completed
  preview days — real user data untouched): habit tap false → true on first
  tap; streak widget/page show 7 days, Young Plant stage, milestone badge;
  govt holidays present in calendar; Jan 30 = Working Saturday; phone
  (375×840) and laptop (1280px) light + dark screenshots reviewed.

## 2026-12-28 — Mobile-first app redesign (earlier the same day)
- App-like shell: labelled-then-icon menu, bottom bar with "More", menu drawer
  with plain-English descriptions, bottom-sheet modals, 44px touch targets,
  16px phone inputs, safe-area support.
- Tree logo (seed → sprout → giant tree) added to headers/sidebar/menu/
  loading screen/favicon; dashboard quick actions enlarged; calendar day
  cells restacked for phones; habit/finance wide tables gained swipe hints.
