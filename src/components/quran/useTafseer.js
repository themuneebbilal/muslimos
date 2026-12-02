// Tafseer: global toggle, per-ayah overrides, fetch + cache, edition choice.
import { useEffect, useRef, useState } from 'react';
import { fetchTafseer, TAFSEER_EDITIONS, getDefaultTafseerForLang } from '../../utils/tafseerApi';
import { safeGetItem, safeSetItem } from '../../utils/safeStorage';

export default function useTafseer({ view, activeSurah, verses, visibleCount, ayahElems }) {
  const [showTafseer, setShowTafseer] = useState(false);
  const [onCards, setOnCards] = useState(new Set());
  const [offCards, setOffCards] = useState(new Set());
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(new Set());
  const [errors, setErrors] = useState({});
  const [expanded, setExpanded] = useState(new Set());
  const [edition, setEdition] = useState(() => {
    const saved = safeGetItem('mos_tafseer_edition', null);
    if (saved && TAFSEER_EDITIONS.find((e) => e.id === saved)) return saved;
    return getDefaultTafseerForLang(safeGetItem('mos_lang', 'en'));
  });
  const abortRef = useRef(new AbortController());

  function resetAbort() {
    abortRef.current.abort();
    abortRef.current = new AbortController();
  }

  function shouldShow(abs) {
    if (onCards.has(abs)) return true;
    if (offCards.has(abs)) return false;
    return showTafseer;
  }

  function doFetch(verse) {
    const abs = verse.abs;
    if (cache[abs] || loading.has(abs)) return;
    setLoading((prev) => new Set(prev).add(abs));
    setErrors((prev) => { const n = { ...prev }; delete n[abs]; return n; });
    fetchTafseer(activeSurah, verse.vn, edition, abortRef.current.signal)
      .then((text) => {
        setCache((prev) => ({ ...prev, [abs]: text }));
        setLoading((prev) => { const n = new Set(prev); n.delete(abs); return n; });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setLoading((prev) => { const n = new Set(prev); n.delete(abs); return n; });
        setErrors((prev) => ({ ...prev, [abs]: err.message || 'Failed to load' }));
      });
  }

  function toggleCard(verse) {
    const abs = verse.abs;
    if (shouldShow(abs)) {
      setOnCards((prev) => { const n = new Set(prev); n.delete(abs); return n; });
      setOffCards((prev) => new Set(prev).add(abs));
    } else {
      setOffCards((prev) => { const n = new Set(prev); n.delete(abs); return n; });
      setOnCards((prev) => new Set(prev).add(abs));
      doFetch(verse);
    }
  }

  function toggleGlobal() {
    const willBeOn = !showTafseer;
    setShowTafseer(willBeOn);
    setOnCards(new Set());
    setOffCards(new Set());
    if (!willBeOn) {
      resetAbort();
      setLoading(new Set());
    }
  }

  /** Switch edition (from settings or a language change). Clears the cache. */
  function changeEdition(ed) {
    resetAbort();
    setEdition(ed);
    safeSetItem('mos_tafseer_edition', ed);
    setCache({});
    setLoading(new Set());
    setErrors({});
    setExpanded(new Set());
  }

  function toggleExpanded(abs) {
    setExpanded((prev) => {
      const n = new Set(prev);
      if (n.has(abs)) n.delete(abs); else n.add(abs);
      return n;
    });
  }

  // Auto-fetch tafseer for ayahs as they approach the viewport.
  useEffect(() => {
    if (!showTafseer || view !== 'read' || verses.length === 0) return undefined;
    const elMap = new WeakMap();
    const obs = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const verse = elMap.get(entry.target);
        if (verse) doFetch(verse);
        obs.unobserve(entry.target);
      }
    }, { rootMargin: '300px' });

    for (const v of verses.slice(0, visibleCount)) {
      const el = ayahElems.current[v.abs];
      if (el && !cache[v.abs]) {
        elMap.set(el, v);
        obs.observe(el);
      }
    }
    return () => obs.disconnect();
  }, [showTafseer, view, visibleCount, edition, activeSurah]);

  // Reset per-ayah state on surah change. The cache is kept (abs keys are global).
  useEffect(() => {
    setOnCards(new Set());
    setOffCards(new Set());
    resetAbort();
    setLoading(new Set());
    setErrors({});
    setExpanded(new Set());
  }, [activeSurah]);

  return {
    showTafseer,
    edition,
    setEdition,
    cache,
    loading,
    errors,
    expanded,
    shouldShow,
    doFetch,
    toggleCard,
    toggleGlobal,
    changeEdition,
    toggleExpanded,
  };
}
