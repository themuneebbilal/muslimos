// Hash router. Every screen has an address such as #/quran/18 or #/hadith/nawawi,
// so refresh, deep links and the Android back button all work from browser history.

export const PAGES = [
  'home', 'prayers', 'quran', 'worship', 'hadith', 'learn',
  'qibla', 'settings', 'about', 'journal', 'calendar',
];
const PAGE_SET = new Set(PAGES);

export const EMPTY_ROUTE = { page: 'home', collection: null, guide: null, surah: null, ayah: null };

function toInt(value) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : null;
}

export function parseHash(hash = window.location.hash) {
  const parts = String(hash || '').replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [rawPage, a, b] = parts;
  const page = PAGE_SET.has(rawPage) ? rawPage : 'home';
  const route = { ...EMPTY_ROUTE, page };
  if (page === 'hadith' && a) route.collection = a;
  if (page === 'learn' && a) route.guide = a;
  if (page === 'quran' && a) {
    const surah = toInt(a);
    if (surah && surah >= 1 && surah <= 114) {
      route.surah = surah;
      route.ayah = toInt(b);
    }
  }
  return route;
}

export function routeToHash(route) {
  const r = { ...EMPTY_ROUTE, ...route };
  if (r.page === 'home') return '#/';
  if (r.page === 'hadith' && r.collection) return `#/hadith/${encodeURIComponent(r.collection)}`;
  if (r.page === 'learn' && r.guide) return `#/learn/${encodeURIComponent(r.guide)}`;
  if (r.page === 'quran' && r.surah) return `#/quran/${r.surah}${r.ayah ? `/${r.ayah}` : ''}`;
  return `#/${r.page}`;
}

export function sameRoute(a, b) {
  return routeToHash(a) === routeToHash(b);
}
