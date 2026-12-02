# MuslimOS UI overhaul — single-session plan (staging only)

Branch: `feat/ui-overhaul` → merged into `staging` → https://muslimos-staging.vercel.app.
Nothing goes to `main` (production) without the owner's review.

## Goals
1. One coherent design system (tokens + shared components) used by every screen, light and dark.
2. A proper desktop experience: persistent sidebar, wide layouts that use the width, reading measures for text.
3. A clean mobile experience: top bar per screen, 5-tab bottom bar, no floating buttons over content.
4. Fix the real bugs the reviews found (see "Bugs" below).
5. Smaller, cleaner components: shared primitives instead of 400+ inline styles and 5 header variants.

## Brand (fixed)
Amiri (display + Arabic) and DM Sans (UI). Emerald `#0B6B4F`, gold `#C9A84C`, cream `#FBF8F1`. Islamic geometric pattern as texture only.

## Design system (`src/styles/ui.css`, `src/components/ui/`)
- Semantic tokens defined once for light and once for `body.dark-mode`: `--canvas`, `--surface`, `--surface-2/3`, `--ink-1..4`, `--line`, `--accent*`, `--gold*`, `--hero-*`, `--side-*`.
- Rule: new CSS uses tokens only. No literal `rgba(255,255,255,…)` surfaces (that is what broke dark mode).
- Emerald "hero" surface (`.ui-hero`) at most once per screen. Everything else is cream/white cards with emerald accents.
- Primitives: `Page`, `PageHeader`, `Section`, `Card`, `List`/`ListRow`, `IconBadge`, `Segmented`, `Chip`, `Pill`, `Toggle`, `Button`, `IconButton`, `SearchField`, `Stat`, `Progress`, `EmptyState`, `Sheet`.

## Information architecture
- Desktop sidebar (≥1024px), flat, always expanded:
  - Today: Home, Prayer Times, Qibla
  - Read: Quran, Hadith, Learn
  - Practice: Worship, Journal, Calendar
  - Footer: Settings, About, theme switch
  - Next-prayer mini card at top. No fake "14 day streak". No "Soon" rows.
- Mobile: sticky top bar (brand or back + title, menu) and bottom tabs Home · Prayer · Quran · Worship · More (More opens the drawer with everything).
- Hash routes for every screen (`#/quran/18`, `#/hadith/nawawi40`, `#/learn/salah`, …).

## Screens
| Screen | Direction |
|---|---|
| Home | Greeting + city + dates; prayer hero (8 col) + Qibla/Today rail (4 col); continue reading + ayah of the day; 4 shortcut tiles; upcoming + streak/khatm. No Arabic mastheads. |
| Prayer Times | Slim hero with countdown + day timeline; 6-row table (start/end/status); side card (date, method, location, Qibla). Fix status bug. |
| Quran list | Header + single search; segmented Surahs/Juz/Saved; continue-reading card; surah grid (3–4 cols) with star medallions. |
| Quran reader | Reading column (~760px), right-aligned Arabic, translation not italic, gold ayah medallion, compact per-ayah toolbar, tafseer expandable. |
| Worship | Desktop two columns: sticky tasbeeh ring + checklist on left, adhkar on right. Mobile: single-line section headers, no duplicate counters. |
| Qibla | Large compass + facts panel; single title; hide sensor CTA without sensor. |
| Hadith | Hadith-of-the-day hero + saved; collection grid grouped (Kutub al-Sittah / Other); one download action per card. |
| Collection | Reading column ~720px, side rail with language/chapters on desktop. |
| Learn / Guide | Grouped guide grid; guide reader with sticky TOC on desktop, prev/next bar on mobile. |
| Calendar | Correct weekday offset, month nav, Gregorian dates in cells, upcoming list beside grid. |
| Journal | Composer first, labelled chip rows, entries timeline. |
| Settings | Grouped inset lists; segmented/toggles; method + reciter as selectors; danger zone. |
| About | Prose cards, no settings chrome. |

## Bugs found by review (fix in this pass)
- Prayer Times marks later prayers as "passed" (`getPrayerStatus` adds 24h). Fajr missing from grid.
- Drawer shows hardcoded "14 day streak" while home shows 0.
- Home "Prayers 1/5 completed" counts elapsed prayers, not completed ones → relabel.
- Calendar grid always starts on Monday with 30 days.
- `content-visibility` with 320px intrinsic size makes long lists jump → `contain-intrinsic-size: auto 220px`.
- Qibla title rendered twice. Hamburger overlaps page controls on mobile.
- Settings: buttons with no action; import JSON without try/catch; red default sliders.
- Accessibility: no focus styles, no aria labels on icon buttons, clickable divs.

## Process
1. Router + screenshot harness (`scripts/ui-shots.mjs`). ✅
2. Opus reviews of every screen (findings above). ✅
3. Design system + shell (sidebar, tab bar, top bar).
4. Screens rebuilt in parallel by area, each on the shared primitives.
5. Screenshot every screen light/dark × desktop/mobile, Opus visual QA pass, fix.
6. Build + Playwright smoke tests, merge to `staging`, push.
