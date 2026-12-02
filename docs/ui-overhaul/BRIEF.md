# Brief for screen rebuilds (read fully before editing)

You are rebuilding one area of the MuslimOS app (React 18 + Vite, also a Capacitor Android app) on the new design system. Repo: `E:\Dev\muslimos`, branch `feat/ui-overhaul`. Several agents work in this same working tree at the same time on different files.

## Hard rules
- Only edit the files your task lists as yours. Never edit: `src/styles/ui.css`, `src/components/ui/index.jsx`, `src/components/shell/*`, `src/App.jsx`, `src/main.jsx`, `src/utils/router.js`, `package.json`, tests, or another area's files. If you need a shared change, describe it in your final report instead.
- Do not run git commands that change state (no commit, add, stash, checkout, reset). Read-only git (diff, log, show) is fine.
- Keep every feature and behaviour: data, storage keys (`mos_*`), audio, sharing, downloads, bookmarks. This is a UI/structure overhaul, not a feature cut. Fix the bugs listed for your area.
- Brand is fixed: Amiri (display + Arabic), DM Sans (UI); emerald, gold, cream. Do not add fonts or dependencies.
- Your page CSS goes in a NEW file `src/styles/pages/<area>.css`, imported from your component. Use only the tokens from `src/styles/ui.css` (`--surface`, `--surface-2`, `--surface-3`, `--surface-sunken`, `--surface-hover`, `--ink-1..4`, `--line`, `--line-strong`, `--accent`, `--accent-strong`, `--accent-soft`, `--accent-softer`, `--accent-ink`, `--gold`, `--gold-text`, `--gold-soft`, `--rose`, `--rose-soft`, `--sky`, `--sky-soft`, `--hero-*`, `--radius-*`, `--shadow-*`, `--font-*`, `--ease`, `--reading-max`). NO literal white/grey rgba surfaces: that is what broke dark mode. Dark mode is `body.dark-mode`; if you use tokens it works automatically. Prefix your classes with your area (e.g. `qr-`, `hd-`) so nothing collides.
- Remove inline `style={{}}` where a class does the job. Stop importing old global CSS from your components if you no longer need it (old files: `home-promoted.css`, `prayer-times.css`, `ritual-pages.css`, the `settingsv2-*` block in `drawer.css`). Do not delete or edit the old CSS files themselves; cleanup happens at the end.

## Shared primitives (`import { ... } from '../ui'` — read `src/components/ui/index.jsx` and `src/styles/ui.css` first)
`Page`, `PageHeader {eyebrow,title,titleAr,subtitle,onBack,actions}`, `Section {title,subtitle,action,onAction}`, `Card {tone:'default'|'soft'|'accent'|'gold', padding:'md'|'lg', flush, onClick}`, `Hero` (rich emerald surface, at most ONE per screen), `List` + `ListRow {icon,tone,title,subtitle,trailing,onClick,extra}`, `IconBadge {tone:'accent'|'gold'|'rose'|'sky'|'neutral'|'solid', size:'sm'|'lg'}`, `IconButton {label (required), variant:'ghost', size:'sm', active}`, `Button {variant:'primary'|'secondary'|'ghost'|'gold'|'danger', size:'sm', block}`, `Segmented {options:[{value,label}], value, onChange, label, size:'sm', block}`, `Chip {active,onClick,size:'sm'}`, `Pill {tone}`, `Toggle {checked,onChange,label}`, `SearchField {value,onChange,placeholder}`, `Stat {label,value,suffix,hint}`, `Progress {value 0..1}`, `EmptyState {icon,title,body,action}`, `Sheet {open,onClose,title}`, `Ornament`. CSS helpers: `.ui-grid.cols-2/3/4`, `.ui-split` (main + 360px sticky side column at ≥1100px; put the side in `.ui-split-side`), `.ui-reading` (760px measure), `.ui-arabic`, `.ui-urdu`, `.ui-muted`, `.ui-tabular`, `.ui-eyebrow`, `.ui-section-title`, `.ui-skeleton`. Icons: `src/components/Icons.jsx`.

## Layout facts
- The shell already provides: desktop sidebar (≥1024px), mobile sticky top bar with Back + Menu, mobile bottom tab bar. Do NOT render your own hamburger/menu button or fixed bottom bars that collide with the tab bar (68px + safe area).
- Content column is up to 1180px wide on desktop. Use the width: grids and two-column splits on desktop, single column on phones (390px). Long text (ayahs, hadith, guides) uses a reading measure (~720–760px).
- Every screen starts with `<Page>` and `<PageHeader>` (pass `onBack` where the screen has a parent; it shows on desktop only, mobile uses the top bar).
- Breakpoints: 560, 768, 1024, 1100, 1440.

## Quality bar
Premium, calm, coherent. Clear hierarchy, generous but not wasteful spacing, tabular numbers for times/counts, readable Arabic (Amiri, line-height ~2), 44px touch targets, visible focus (`:focus-visible` is global), aria-labels on icon buttons, real `<button>`s for clickable things. No decorative Arabic mastheads over every section; one restrained ornament is fine.

## Verify before you finish
1. Build into your own folder so you don't clash with others: `npx vite build --outDir <your scratch dir>/dist --emptyOutDir` (run in the repo root). Must succeed.
2. Run a dev server on YOUR port: `npx vite --port <PORT> --strictPort --host 127.0.0.1` (background), then screenshot your screens:
   `ONLY=<names> node scripts/ui-shots.mjs <your scratch dir>/shots http://127.0.0.1:<PORT>`
   Route names: home, prayers, quran, quran-surah, worship, hadith, hadith-collection, learn, guide, qibla, calendar, journal, settings, about. It writes desktop/mobile × light/dark PNGs and `problems.txt` (console errors, horizontal overflow). Look at every image yourself, fix what's wrong, re-shoot. At least two iterations. Stop the dev server at the end.
3. Final report (under 300 words): what you changed, bugs fixed, any shared-file changes you need, anything left undone.
