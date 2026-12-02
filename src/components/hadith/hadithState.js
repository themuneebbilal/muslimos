// Shared helpers for the hadith library and reader.
import { getCachedCount, getCollectionDownloadState, hasIncludedHadith, isFullyDownloaded } from '../../utils/hadithApi';
import { safeGetItem, safeGetJSON, safeSetItem, safeSetJSON } from '../../utils/safeStorage';

export const KUTUB_SITTAH = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah'];

export const TIERS = {
  essential: { label: 'Essential', tone: 'gold' },
  primary: { label: 'Primary', tone: 'accent' },
  secondary: { label: 'Secondary', tone: undefined },
};

const LAST_KEY = 'mos_hadith_last';

export function readLastCollection() {
  const v = safeGetJSON(LAST_KEY, null);
  return v && typeof v.id === 'string' ? v : null;
}

export function writeLastCollection(id) {
  safeSetJSON(LAST_KEY, { id, at: Date.now() });
}

export function readLang() {
  return safeGetItem('mos_lang', 'en') === 'ur' ? 'ur' : 'en';
}

/** Persist the app language (shared with Settings) and tell other screens. */
export function writeLang(lang) {
  safeSetItem('mos_lang', lang);
  try { window.dispatchEvent(new CustomEvent('mos:lang', { detail: lang })); } catch {}
}

/** Offline/download state for a collection card. */
export function getCardState(c) {
  if (c.bundled) return { status: 'bundled', cached: c.totalHadith, pct: 100 };
  if (isFullyDownloaded(c.id)) {
    return { ...getCollectionDownloadState(c.id), status: 'downloaded', cached: getCachedCount(c.id), pct: 100 };
  }
  const meta = getCollectionDownloadState(c.id);
  const includedCount = hasIncludedHadith(c.apiName || c.id) ? getCachedCount(c.apiName || c.id) : 0;
  const offlineCount = getCachedCount(c.id);
  const cached = Math.max(includedCount, offlineCount);
  const status = (meta.status && meta.status !== 'remote')
    ? meta.status
    : includedCount > 0 ? 'included' : cached > 0 ? 'partial' : 'remote';
  const total = meta.totalExpected || c.totalHadith;
  const pct = total ? Math.min(100, Math.round(((meta.downloadedCount || 0) / total) * 100)) : 0;
  return { ...meta, status, cached, includedCount, offlineCount, pct };
}

export function formatBytes(bytes) {
  if (!bytes) return '~0 MB';
  return `~${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
