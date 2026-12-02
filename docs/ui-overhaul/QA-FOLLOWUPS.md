# Open polish items from the final Opus desktop QA (not yet fixed)

High
1. Quran surah grid: English meaning wraps after first word ("The / Opening · 7 ayahs"); At-Tawbah meta runs under the bookmark (quran.css `.qr-surah-meta`, `.qr-surah-text`, add ellipsis on desktop).
2. Home ayah of the day: ayah separator renders as an empty cartouche glyph (home.css `.home-ayah-ar` font fallback).
3. Guide illustration tile stays cream in dark mode; decorative circles spill past its frame (learn.css `.gi-frame`).
4. Home hero: ~130px dead space when stretched to the rail height (home.css `.home-hero` justify-content).
5. Page headers inconsistent: back button shown on top-level screens (prayers, qibla, calendar, learn, journal, settings, about) but not others; eyebrow/Arabic title missing on journal/settings/about; back button not aligned with the title (ui.css `.ui-page-header-back`). Rule to apply: no `onBack` on sidebar destinations; always eyebrow + titleAr.

Medium
6. Prayer timeline labels alternate unpredictably; "now" tick crosses the Sunrise label; Isha at 75% leaves the end empty.
7. Prayer table: "Next" row is inset 4px with a rounded outline, out of line with other rows.
8. Next-prayer chip is cream in light, gold in dark (`.home-slot.is-next`).
9. Hadith: search floats alone above the hero; Saved / Start here cards stretch with content floating mid-card.
10. Calendar: legend shows "Sacred day" with no marked cell this month; card ends 240px above the Upcoming list.
11. Worship: sticky left column taller than the viewport hides the last checklist rows.
12. Settings content capped at 720px; right edge doesn't match other screens.
13. Qibla bearing shown as 260° and 260.4° in different fonts; Kaaba marker overlaps the W ticks.
14. Quran hero progress track stops at ~55% width; "14%" reads like a wrong number next to "Ayah 1 of 7".

Low
15. Sidebar footer "Your location / Made for the Ummah" wraps over 3 lines.
16. Journal: "Isha" chip wraps alone; empty state card style differs; disabled Save has low contrast in dark.
17. Worship: "La ilaha illAllah" chip wraps alone; dua category tiles have uneven heights.
18. Guide: disabled "Previous" is nearly invisible.
19. Home "Today's prayers": "5:19 AM" vs "at 11:52 AM"; dark-mode weekday chips nearly invisible.
20. Settings theme subtitle mentions Auto even when Light/Dark is selected.

Not yet run: the mobile visual QA pass (stopped early).
