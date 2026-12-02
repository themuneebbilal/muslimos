// Screenshot every screen of the app at desktop and phone size, light and dark.
// Usage: node scripts/ui-shots.mjs <outDir> [baseUrl]
// Expects a server already running (npm run preview -- --port 4173).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.argv[2] || 'ui-shots');
const base = process.argv[3] || 'http://127.0.0.1:4173';
fs.mkdirSync(outDir, { recursive: true });

// Each route is a hash path. The app's router reads location.hash.
const ROUTES = [
  ['home', '#/'],
  ['prayers', '#/prayers'],
  ['quran', '#/quran'],
  ['quran-surah', '#/quran/18'],
  ['worship', '#/worship'],
  ['hadith', '#/hadith'],
  ['hadith-collection', '#/hadith/nawawi40'],
  ['learn', '#/learn'],
  ['guide', '#/learn/salah'],
  ['qibla', '#/qibla'],
  ['calendar', '#/calendar'],
  ['journal', '#/journal'],
  ['settings', '#/settings'],
  ['about', '#/about'],
];

const VIEWPORTS = [
  ['desktop', { width: 1440, height: 900 }, false],
  ['mobile', { width: 390, height: 844 }, true],
];

const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const themes = (process.env.THEMES || 'light,dark').split(',');
const full = process.env.FULL !== '0';

const browser = await chromium.launch();
const problems = [];
for (const [vpName, viewport, isMobile] of VIEWPORTS) {
  if (process.env.VP && process.env.VP !== vpName) continue;
  for (const theme of themes) {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: isMobile ? 2 : 1,
      isMobile,
      hasTouch: isMobile,
      geolocation: { latitude: 31.5204, longitude: 74.3587 },
      permissions: ['geolocation'],
    });
    await context.addInitScript((t) => {
      try { localStorage.setItem('mos_theme', t); } catch {}
    }, theme);
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`${vpName}/${theme}: pageerror ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`${vpName}/${theme}: console ${m.text().slice(0, 200)}`); });
    await page.route(/alquran\.cloud|cdn\.islamic\.network|everyayah|mp3quran/, (r) => r.abort());
    for (const [name, hash] of ROUTES) {
      if (only && !only.includes(name)) continue;
      await page.goto(`${base}/${hash}`, { waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(1800);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 1) problems.push(`${vpName}/${theme}/${name}: horizontal overflow ${overflow}px`);
      const file = path.join(outDir, `${vpName}-${theme}-${name}.png`);
      await page.screenshot({ path: file, fullPage: full });
    }
    await context.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(outDir, 'problems.txt'), problems.join('\n'));
console.log(`shots in ${outDir}; ${problems.length} problems`);
console.log(problems.slice(0, 40).join('\n'));
