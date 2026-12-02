# Visual QA status

Three Opus QA passes were run on the redesign (desktop, then desktop re-check + mobile).
All findings from those passes were fixed on 2026-12-02 except the items below.

Known, deliberately left:
- Guide reader on mobile keeps ~180px under the last card: it is the slot for the sticky Prev/Next bar plus the space above the tab bar.
- Prayer Times desktop: the side column ends ~30px below the table footnote (close, not exact).
- Journal: the large Amiri "J" sits a few px left of the margin (glyph side-bearing).
- Morning/evening adhkar have no Urdu translation in `src/data/adhkar.js`; Urdu mode falls back to English.
- Full-page screenshots show far-below list items as blank boxes because of `content-visibility`; real scrolling paints them.

Not yet done (next steps):
- Test on a real Android device (Capacitor build) and an iPhone; the screenshots use desktop Chromium emulation.
- The Quran text bundle (`QuranReader` chunk, ~3.7 MB) could be split per surah for faster first load.
