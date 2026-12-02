// Saved state for the Quran: ayah collections (incl. Favorites), favourite
// surahs and ayah bookmarks. Storage keys are unchanged.
import { useCallback, useRef, useState } from 'react';
import { safeGetJSON, safeSetJSON } from '../../utils/safeStorage';

const makeDefaults = () => [
  { id: 'col_fav', name: 'Favorites', icon: 'heart', color: 'gold', ayahs: [], createdAt: new Date().toISOString() },
  { id: 'col_motiv', name: 'Motivation', icon: 'lightning', color: 'emerald', ayahs: [], createdAt: new Date().toISOString() },
  { id: 'col_duas', name: 'Duas from Quran', icon: 'hands', color: 'emerald', ayahs: [], createdAt: new Date().toISOString() },
];

export const COLLECTION_ICONS = {
  heart: 'M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z',
  lightning: 'M13 2L3 14h9l-1 8 10-12h-9l1-8',
  hands: 'M7 20c0-4 1-6 3-8 1.5-1.5 2-3 2-5V4 M17 20c0-4-1-6-3-8-1.5-1.5-2-3-2-5V4 M5 20h14',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  star: 'M12,2 L15.09,8.26 L22,9.27 L17,14.14 L18.18,21.02 L12,17.77 L5.82,21.02 L7,14.14 L2,9.27 L8.91,8.26z',
  bookmark: 'M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z',
};

// Stored colour names map to token-based tones.
export const COLLECTION_TONES = { gold: 'gold', emerald: 'accent', blue: 'sky', danger: 'rose' };

export function CollectionIcon({ icon, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={COLLECTION_ICONS[icon] || COLLECTION_ICONS.heart} />
    </svg>
  );
}

export default function useQuranCollections(showToast) {
  const [bookmarks, setBookmarks] = useState(() => safeGetJSON('mos_ayah_bm', []));
  const [favoriteSurahs, setFavoriteSurahs] = useState(() => safeGetJSON('mos_surah_favorites', []));
  const [collections, setCollections] = useState(() => {
    try {
      const saved = safeGetJSON('mos_ayah_collections', null);
      return saved?.collections || makeDefaults();
    } catch { return makeDefaults(); }
  });
  // Latest collections for callbacks that must stay stable.
  const colsRef = useRef(collections);
  colsRef.current = collections;

  const saveCollections = useCallback((cols) => {
    colsRef.current = cols;
    setCollections(cols);
    safeSetJSON('mos_ayah_collections', { collections: cols });
  }, []);

  const addAyahToCollection = useCallback((colId, surah, ayah) => {
    const current = colsRef.current;
    const updated = current.map((c) => {
      if (c.id !== colId) return c;
      if (c.ayahs.find((a) => a.surah === surah && a.ayah === ayah)) return c;
      return { ...c, ayahs: [...c.ayahs, { surah, ayah }] };
    });
    saveCollections(updated);
    const col = current.find((c) => c.id === colId);
    showToast?.(`Saved to ${col?.name || 'collection'}`);
  }, [saveCollections, showToast]);

  const removeAyahFromCollection = useCallback((colId, surah, ayah) => {
    const updated = colsRef.current.map((c) => {
      if (c.id !== colId) return c;
      return { ...c, ayahs: c.ayahs.filter((a) => !(a.surah === surah && a.ayah === ayah)) };
    });
    saveCollections(updated);
  }, [saveCollections]);

  const isFavoritedAyah = useCallback((surah, ayah) => {
    const fav = collections.find((c) => c.id === 'col_fav');
    return !!fav?.ayahs?.some((item) => item.surah === surah && item.ayah === ayah);
  }, [collections]);

  const toggleFavoriteAyah = useCallback((surah, ayah) => {
    const favorites = colsRef.current.find((c) => c.id === 'col_fav');
    if (!favorites) return;
    if (favorites.ayahs.some((item) => item.surah === surah && item.ayah === ayah)) {
      removeAyahFromCollection(favorites.id, surah, ayah);
      showToast?.('Removed from Favorites');
      return;
    }
    addAyahToCollection(favorites.id, surah, ayah);
  }, [addAyahToCollection, removeAyahFromCollection, showToast]);

  const createCollection = useCallback(({ name, icon, color }) => {
    if (!name?.trim()) return null;
    const col = {
      id: `col_${Date.now()}`,
      name: name.trim(),
      icon,
      color,
      ayahs: [],
      createdAt: new Date().toISOString(),
    };
    saveCollections([...colsRef.current, col]);
    return col;
  }, [saveCollections]);

  const deleteCollection = useCallback((colId) => {
    saveCollections(colsRef.current.filter((c) => c.id !== colId));
  }, [saveCollections]);

  const toggleBookmark = useCallback((id) => {
    setBookmarks((prev) => {
      const updated = prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id];
      safeSetJSON('mos_ayah_bm', updated);
      return updated;
    });
  }, []);

  const toggleSurahFavorite = useCallback((surahNum) => {
    setFavoriteSurahs((prev) => {
      const updated = prev.includes(surahNum) ? prev.filter((item) => item !== surahNum) : [...prev, surahNum];
      safeSetJSON('mos_surah_favorites', updated);
      return updated;
    });
  }, []);

  return {
    collections,
    bookmarks,
    favoriteSurahs,
    addAyahToCollection,
    removeAyahFromCollection,
    isFavoritedAyah,
    toggleFavoriteAyah,
    createCollection,
    deleteCollection,
    toggleBookmark,
    toggleSurahFavorite,
  };
}
