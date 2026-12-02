// Quran text helpers: full-text search index, verse building and Arabic
// tokenisation for word-by-word (karaoke) highlighting.
import SURAHS_META from '../../data/surahMeta';
import SURAH_TEXT from '../../data/quranText.json';
import { getAbsoluteAyahNumber } from '../../utils/ayahMapping';

export { SURAHS_META, SURAH_TEXT };

export const SURAH_BY_NUM = SURAHS_META.reduce((acc, s) => { acc[s.n] = s; return acc; }, {});

let searchIndexCache = null;
let surahNameIndexCache = null;

function getSurahNameIndex() {
  if (!surahNameIndexCache) {
    surahNameIndexCache = SURAHS_META.map((surah) => ({
      ...surah,
      nmLower: surah.nm.toLowerCase(),
      mnLower: surah.mn.toLowerCase(),
    }));
  }
  return surahNameIndexCache;
}

function getSearchIndex() {
  if (searchIndexCache) return searchIndexCache;

  const index = [];
  for (const surahNum of Object.keys(SURAH_TEXT)) {
    const surah = parseInt(surahNum, 10);
    const text = SURAH_TEXT[surah];
    const meta = SURAH_BY_NUM[surah];
    if (!text || !meta) continue;

    for (let i = 0; i < text.e.length; i += 1) {
      index.push({
        surah,
        ayah: i + 1,
        en: text.e[i].toLowerCase(),
        ur: (text.u?.[i] || '').toLowerCase(),
        ar: text.a[i],
        enRaw: text.e[i],
        urRaw: text.u?.[i] || '',
        arRaw: text.a[i],
        name: meta.nm,
        nameAr: meta.ar,
        abs: getAbsoluteAyahNumber(surah, i + 1),
      });
    }
  }

  searchIndexCache = index;
  return searchIndexCache;
}

/** Full-text search over English and Urdu, plus surah-name matches. Max 50 results. */
export function searchQuran(query) {
  if (!query || query.length < 3) return [];

  const q = query.toLowerCase();
  const searchIndex = getSearchIndex();
  const surahNameIndex = getSurahNameIndex();
  const results = [];

  for (const v of searchIndex) {
    if (results.length >= 50) break;
    if (v.en.includes(q) || v.ur.includes(q)) results.push(v);
  }

  if (results.length < 50) {
    for (const s of surahNameIndex) {
      if (s.nmLower.includes(q) || s.mnLower.includes(q)) {
        const first = searchIndex.find((v) => v.surah === s.n && v.ayah === 1);
        if (first && !results.find((r) => r.surah === first.surah && r.ayah === first.ayah)) {
          results.push(first);
          if (results.length >= 50) break;
        }
      }
    }
  }
  return results;
}

/** Filters surah metadata by English name, meaning or number. */
export function filterSurahs(query) {
  if (!query) return SURAHS_META;
  const q = query.toLowerCase();
  return SURAHS_META.filter((s) =>
    s.nm.toLowerCase().includes(q) || s.mn.toLowerCase().includes(q) || String(s.n).includes(q)
  );
}

// Strip Bismillah prefix from verse 1 for surahs 2-114 (except 9).
// The reader shows the Bismillah separately, so it is not duplicated in the text.
const BISMILLAH_RE = /^[ب][ِ]?[س][ْ]?[م][ِ]?\s+[ٱا]?[ل][ل][ّ]?[َ]?[ه][ِ]?\s+[ٱا]?[ل][ر][ّ]?[َ]?[ح][ْ]?[م][َ]?[ٰ]?[ن][ِ]?\s+[ٱا]?[ل][ر][ّ]?[َ]?[ح][ِ]?[ي][م][ِ]?\s*/;

/** Builds the verse list for a surah: { idx, vn, ar, en, ur, abs }. */
export function buildVerses(surahNum) {
  if (!surahNum) return [];
  const text = SURAH_TEXT[surahNum];
  if (!text) return [];
  const arr = [];
  const stripBismillah = surahNum !== 1 && surahNum !== 9;
  for (let i = 0; i < text.a.length; i++) {
    let ar = text.a[i];
    if (i === 0 && stripBismillah) ar = ar.replace(BISMILLAH_RE, '');
    arr.push({ idx: i, vn: i + 1, ar, en: text.e[i], ur: text.u?.[i] || '', abs: getAbsoluteAyahNumber(surahNum, i + 1) });
  }
  return arr;
}

const ARABIC_LETTER_RE = /[ء-غف-يٮ-ٯٱ-ۓۺ-ۿ]/;

export function tokenizeArabicWords(text) {
  const tokens = text.trim().split(/\s+/).map((token) => ({
    token,
    highlightable: ARABIC_LETTER_RE.test(token),
  }));
  const spokenIndices = tokens.reduce((acc, token, index) => {
    if (token.highlightable) acc.push(index);
    return acc;
  }, []);
  return { tokens, spokenIndices };
}

export function resolveHighlightIndex(spokenIndices, rawIndex) {
  if (!spokenIndices.length || rawIndex < 0) return -1;
  if (rawIndex < spokenIndices.length) return spokenIndices[rawIndex];
  if (rawIndex >= 1 && rawIndex <= spokenIndices.length) return spokenIndices[rawIndex - 1];
  return -1;
}

/** Maps a timing segment to a spoken-word index (same maths the reader always used). */
export function wordIndexFromSegment(verseTiming, segIdx, spokenCount) {
  const segment = verseTiming.segments[segIdx];
  const rawWordIndex = Number(segment?.wordIndex);
  const fallback = Math.round((segIdx / Math.max(verseTiming.segments.length - 1, 1)) * Math.max(spokenCount - 1, 0));
  if (!Number.isFinite(rawWordIndex)) return fallback;
  if (rawWordIndex >= 1 && rawWordIndex <= spokenCount) return rawWordIndex - 1;
  if (rawWordIndex >= 0 && rawWordIndex < spokenCount) return rawWordIndex;
  return fallback;
}

export const BISMILLAH_AR = 'بِسْمِ اللّهِ الرَّحْمَٰنِ الرَّحِيمِ';
export const BISMILLAH_UR = 'شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے';
export const BISMILLAH_EN = 'In the name of Allah, the Most Gracious, the Most Merciful';

/** English meaning of a surah name, or '' when it only repeats the transliteration ("Hud / Hud"). */
const normName = (x) => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
export function surahMeaning(s) {
  if (!s) return '';
  return normName(s.mn) === normName(s.nm) ? '' : s.mn;
}
