// Quran: surah list (QuranList) and reading view. State and behaviour live
// here and in the hooks under ./quran; presentation lives in ./quran/*.
import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import JUZ_DATA from '../data/juzData';
import { getDefaultTafseerForLang } from '../utils/tafseerApi';
import { markTodayRead } from '../utils/streakTracker';
import { markSurahProgress } from '../utils/khatmTracker';
import { shareAyahAsImage, shareText } from '../utils/shareImage';
import { safeGetItem, safeGetJSON, safeSetItem, safeSetJSON } from '../utils/safeStorage';
import { Page, Ornament } from './ui';
import { SURAH_BY_NUM, SURAH_TEXT, buildVerses } from './quran/searchIndex';
import useQuranCollections from './quran/useQuranCollections';
import useTafseer from './quran/useTafseer';
import useAyahAudio from './quran/useAyahAudio';
import QuranList from './quran/QuranList';
import AyahCard from './quran/AyahCard';
import SurahBanner from './quran/SurahBanner';
import { ReaderToolbar, ReaderBar } from './quran/ReaderToolbar';
import ReaderSettings from './quran/ReaderSettings';
import SurahNavigator from './quran/SurahNavigator';
import SurahPager from './quran/SurahPager';
import CollectionSheet from './quran/CollectionSheet';
import '../styles/pages/quran.css';

const INITIAL_LIST = { query: '', textMode: false, ftQuery: '', ftVisibleCount: 20, listMode: 'surahs', activeCollectionId: null };

export default function QuranReader({ onPlaySurah, reciter = 'ar.alafasy', reciters, ayahAutoplayEnabled = true, requestedSurahOpen = null }) {
  const [view, setView] = useState('list');
  const [activeSurah, setActiveSurah] = useState(null);
  const [lang, setLang] = useState(() => safeGetItem('mos_lang', 'en'));
  const [showTrans, setShowTrans] = useState(true);
  const [arabicSize, setArabicSize] = useState(() => parseFloat(safeGetItem('mos_arabicSize', '1.5')));
  const [transSize, setTransSize] = useState(() => parseFloat(safeGetItem('mos_transSize', '0.9')));
  const [showSettings, setShowSettings] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [autoScrollOn, setAutoScrollOn] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [visibleCount, setVisibleCount] = useState(20);
  const [scrollPct, setScrollPct] = useState(0);
  const [currentVn, setCurrentVn] = useState(1);
  const [barVisible, setBarVisible] = useState(false);
  const [targetAyah, setTargetAyah] = useState(null);
  const [pendingPlayAyah, setPendingPlayAyah] = useState(null); // 'first' | 'last' | null
  const [saveToCollectionAyah, setSaveToCollectionAyah] = useState(null);
  const [transOnCards, setTransOnCards] = useState(new Set());
  const [transOffCards, setTransOffCards] = useState(new Set());
  const [list, setList] = useState(INITIAL_LIST);
  const [toast, setToast] = useState(null);

  const toastTimer = useRef(null);
  const ftDebounce = useRef(null);
  const rafRef = useRef(null);
  const sentinelRef = useRef(null);
  const bannerRef = useRef(null);
  const ayahElems = useRef({});
  const prevAyahHandlerRef = useRef(() => {});
  const nextAyahHandlerRef = useRef(() => {});

  const showToast = useCallback((msg, ms = 3000) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }, []);

  const collectionToast = useCallback((msg) => showToast(msg, 2500), [showToast]);
  const saved = useQuranCollections(collectionToast);
  const meta = activeSurah ? SURAH_BY_NUM[activeSurah] : null;
  const verses = useMemo(() => buildVerses(activeSurah), [activeSurah]);
  const visibleVerses = verses.slice(0, visibleCount);

  const tafseer = useTafseer({ view, activeSurah, verses, visibleCount, ayahElems });
  const audio = useAyahAudio({
    view,
    activeSurah,
    verses,
    reciter,
    reciters,
    ayahAutoplayEnabled,
    visibleCount,
    setVisibleCount,
    ayahElems,
    showToast: (msg) => showToast(msg, 3500),
  });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lastRead = useMemo(() => safeGetJSON('mos_lastRead', null), [view]);

  // ── List state actions (stable) ──
  const listActions = useMemo(() => ({
    update: (fn) => setList(fn),
    search: (val) => {
      setList((prev) => ({ ...prev, query: val, ftVisibleCount: 20 }));
      if (ftDebounce.current) clearTimeout(ftDebounce.current);
      ftDebounce.current = setTimeout(() => {
        setList((prev) => (prev.textMode ? { ...prev, ftQuery: prev.query.trim() } : prev));
      }, 300);
    },
    toggleTextMode: (force) => {
      setList((prev) => {
        const textMode = typeof force === 'boolean' ? force : !prev.textMode;
        return { ...prev, textMode, ftQuery: textMode ? prev.query.trim() : '', ftVisibleCount: 20 };
      });
    },
    clearSearch: () => setList((prev) => ({ ...prev, query: '', ftQuery: '', textMode: false, ftVisibleCount: 20 })),
  }), []);

  // ── Navigation ──
  function openSurah(num) {
    if (!SURAH_TEXT[num]) return;
    setActiveSurah(num);
    setView('read');
    window.scrollTo({ top: 0 });
  }

  function openAyah(surah, ayah) {
    setTargetAyah(ayah);
    openSurah(surah);
  }

  function openJuz(juz) {
    const j = JUZ_DATA.find((d) => d.juz === juz);
    if (!j || !SURAH_TEXT[j.start.s]) return;
    setTargetAyah(j.start.a);
    openSurah(j.start.s);
  }

  function closeReading() {
    audio.releaseOnClose();
    setAutoScrollOn(false);
    setView('list');
    setActiveSurah(null);
    window.scrollTo({ top: 0 });
  }

  function skipToPrevSurah() {
    if (activeSurah > 1 && SURAH_TEXT[activeSurah - 1]) {
      setPendingPlayAyah('last');
      openSurah(activeSurah - 1);
    }
  }

  function skipToNextSurah() {
    if (activeSurah < 114 && SURAH_TEXT[activeSurah + 1]) {
      setPendingPlayAyah('first');
      openSurah(activeSurah + 1);
    }
  }

  function scrollToAyahIndex(idx, block) {
    const v = verses[idx];
    if (v && ayahElems.current[v.abs]) {
      ayahElems.current[v.abs].scrollIntoView({ behavior: 'smooth', block });
    }
  }

  function jumpToAyah(num) {
    const idx = verses.findIndex((v) => v.vn === num);
    if (idx < 0) return;
    if (idx >= visibleCount) setVisibleCount(idx + 5);
    setTimeout(() => scrollToAyahIndex(idx, 'center'), 150);
  }

  // ── Effects: reading view ──
  useEffect(() => {
    if (view !== 'read') return undefined;
    const el = sentinelRef.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setVisibleCount((v) => Math.min(v + 20, verses.length));
    }, { rootMargin: '400px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [view, visibleCount, verses.length]);

  useEffect(() => {
    if (view !== 'read') return undefined;
    function onScroll() {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [view]);

  // Sticky bar appears once the surah header has scrolled away.
  useEffect(() => {
    if (view !== 'read') { setBarVisible(false); return undefined; }
    const el = bannerRef.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => {
      setBarVisible(!e.isIntersecting && e.boundingClientRect.top < 0);
    }, { rootMargin: '-120px 0px 0px 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [view, activeSurah]);

  // Track the ayah in the middle of the screen: last-read, streak and khatm.
  useEffect(() => {
    if (view !== 'read' || !activeSurah || !meta) return undefined;
    let timeout;
    let quick;
    function closest() {
      const center = window.innerHeight / 2;
      let closestVn = 1;
      let closestDist = Infinity;
      for (const v of visibleVerses) {
        const el = ayahElems.current[v.abs];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top + rect.height / 2 - center);
        if (dist < closestDist) { closestDist = dist; closestVn = v.vn; }
      }
      return closestVn;
    }
    function onScroll() {
      clearTimeout(quick);
      quick = setTimeout(() => setCurrentVn(closest()), 120);
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const closestVn = closest();
        safeSetJSON('mos_lastRead', { surah: activeSurah, ayah: closestVn, name: meta.nm, ar: meta.ar });
        markTodayRead();
        markSurahProgress(activeSurah, closestVn, meta.v);
      }, 600);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timeout); clearTimeout(quick); };
  }, [view, activeSurah, meta, visibleVerses.length]);

  useEffect(() => {
    if (autoScrollOn) {
      const step = () => { window.scrollBy(0, 0.8); rafRef.current = requestAnimationFrame(step); };
      rafRef.current = requestAnimationFrame(step);
    } else if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [autoScrollOn]);

  // Auto-play after cross-surah navigation.
  useEffect(() => {
    if (view === 'read' && verses.length > 0 && pendingPlayAyah) {
      if (pendingPlayAyah === 'first') {
        audio.playFrom(0);
      } else if (pendingPlayAyah === 'last') {
        const lastIdx = verses.length - 1;
        if (lastIdx >= visibleCount) setVisibleCount(lastIdx + 5);
        audio.playFrom(lastIdx);
      }
      setPendingPlayAyah(null);
    }
  }, [view, activeSurah, verses.length, pendingPlayAyah]);

  useEffect(() => {
    if (!requestedSurahOpen?.surah) return;
    if (requestedSurahOpen?.ayah) setTargetAyah(requestedSurahOpen.ayah);
    if (view !== 'read' || activeSurah !== requestedSurahOpen.surah) openSurah(requestedSurahOpen.surah);
  }, [requestedSurahOpen?.revision]);

  // Browser/Android back from #/quran/18 to #/quran returns to the list.
  const prevHashRef = useRef(typeof window !== 'undefined' ? window.location.hash : '');
  useEffect(() => {
    const h = window.location.hash;
    if (prevHashRef.current === h) return;
    const wasSurah = /^#\/quran\/\d+/.test(prevHashRef.current);
    prevHashRef.current = h;
    if (view === 'read' && wasSurah && /^#\/quran\/?$/.test(h)) closeReading();
  });

  useEffect(() => {
    if (view === 'read' && targetAyah && verses.length > 0) {
      const idx = verses.findIndex((v) => v.vn === targetAyah);
      if (idx >= 0) {
        if (idx >= visibleCount) { setVisibleCount(idx + 10); return; }
        setTimeout(() => {
          scrollToAyahIndex(idx, 'start');
          setTargetAyah(null);
        }, 200);
      }
    }
  }, [view, targetAyah, verses, visibleCount]);

  useEffect(() => {
    if (openMenu === null) return undefined;
    const h = () => setOpenMenu(null);
    const t = setTimeout(() => document.addEventListener('click', h), 0);
    return () => { clearTimeout(t); document.removeEventListener('click', h); };
  }, [openMenu]);

  // Reset reading UI when the surah changes (audio and tafseer reset in their hooks).
  useEffect(() => {
    setVisibleCount(20);
    setOpenMenu(null);
    setShowSettings(false);
    setShowNavigator(false);
    setScrollPct(0);
    setCurrentVn(1);
    setAutoScrollOn(false);
    setTransOnCards(new Set());
    setTransOffCards(new Set());
  }, [activeSurah]);

  // ── Preferences ──
  function applyLanguagePreference(nextLang, { persist = false, syncTafseer = true } = {}) {
    setLang(nextLang);
    if (persist) safeSetItem('mos_lang', nextLang);
    setTransOnCards(new Set());
    setTransOffCards(new Set());
    if (syncTafseer) tafseer.changeEdition(getDefaultTafseerForLang(nextLang));
  }

  function setLangPref(l) { applyLanguagePreference(l, { persist: true, syncTafseer: true }); }
  function saveArabicSize(v) { setArabicSize(v); safeSetItem('mos_arabicSize', v); }
  function saveTransSize(v) { setTransSize(v); safeSetItem('mos_transSize', v); }

  useEffect(() => {
    function syncFromStorage() {
      const nextLang = safeGetItem('mos_lang', 'en');
      if (nextLang !== lang) applyLanguagePreference(nextLang, { persist: false, syncTafseer: true });

      const nextTafseer = safeGetItem('mos_tafseer_edition', tafseer.edition);
      if (nextTafseer && nextTafseer !== tafseer.edition) tafseer.setEdition(nextTafseer);

      const nextArabicSize = parseFloat(safeGetItem('mos_arabicSize', String(arabicSize)));
      const nextTransSize = parseFloat(safeGetItem('mos_transSize', String(transSize)));
      if (Number.isFinite(nextArabicSize) && nextArabicSize !== arabicSize) setArabicSize(nextArabicSize);
      if (Number.isFinite(nextTransSize) && nextTransSize !== transSize) setTransSize(nextTransSize);
    }
    window.addEventListener('storage', syncFromStorage);
    window.addEventListener('mos-settings-change', syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener('mos-settings-change', syncFromStorage);
    };
  }, [lang, arabicSize, transSize, tafseer.edition]);

  // ── Translation (global + per ayah) ──
  function shouldShowTrans(abs) {
    if (transOnCards.has(abs)) return true;
    if (transOffCards.has(abs)) return false;
    return showTrans;
  }

  function toggleCardTrans(abs) {
    if (shouldShowTrans(abs)) {
      setTransOnCards((prev) => { const n = new Set(prev); n.delete(abs); return n; });
      setTransOffCards((prev) => new Set(prev).add(abs));
    } else {
      setTransOffCards((prev) => { const n = new Set(prev); n.delete(abs); return n; });
      setTransOnCards((prev) => new Set(prev).add(abs));
    }
  }

  function toggleGlobalTrans() {
    setShowTrans((prev) => !prev);
    setTransOnCards(new Set());
    setTransOffCards(new Set());
  }

  // ── Ayah actions ──
  const translationOf = (v) => (lang === 'en' ? v.en : (v.ur || v.en));

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); showToast('Copied', 2000); } catch {}
    setOpenMenu(null);
  }

  async function shareAyah(verse) {
    const text = `${verse.ar}\n\n"${translationOf(verse)}"\n\n-- Quran ${activeSurah}:${verse.vn}`;
    setOpenMenu(null);
    await shareText(text, `Quran ${activeSurah}:${verse.vn}`);
  }

  // Keep the Android/desktop player's prev/next wired to this reader.
  useEffect(() => {
    prevAyahHandlerRef.current = audio.playPrevAyah;
    nextAyahHandlerRef.current = audio.playNextAyah;
  });

  useEffect(() => {
    window.__mosQuranReaderControls = {
      prevAyah: () => prevAyahHandlerRef.current?.(),
      nextAyah: () => nextAyahHandlerRef.current?.(),
    };
    return () => {
      if (window.__mosQuranReaderControls) delete window.__mosQuranReaderControls;
    };
  }, []);

  // Stable callbacks for memoised ayah cards: they always call the latest handlers.
  const actionsRef = useRef({});
  actionsRef.current = {
    play: (v, i) => audio.playSingleAyah(v, i),
    playFrom: (v, i) => { audio.playFrom(i); setOpenMenu(null); },
    bookmark: (v) => { saved.toggleBookmark(`${activeSurah}:${v.vn}`); setOpenMenu(null); },
    share: (v) => shareAyah(v),
    menu: (v) => setOpenMenu((m) => (m === v.abs ? null : v.abs)),
    copyArabic: (v) => copyText(v.ar),
    copyTranslation: (v) => copyText(translationOf(v)),
    shareImage: (v) => { shareAyahAsImage(v.ar, translationOf(v), `Quran ${activeSurah}:${v.vn}`, lang); setOpenMenu(null); },
    favorite: (v) => { saved.toggleFavoriteAyah(activeSurah, v.vn); setOpenMenu(null); },
    collect: (v) => { setSaveToCollectionAyah({ surah: activeSurah, ayah: v.vn }); setOpenMenu(null); },
    toggleTrans: (v) => { toggleCardTrans(v.abs); setOpenMenu(null); },
    toggleTafseer: (v) => { tafseer.toggleCard(v); setOpenMenu(null); },
    retryTafseer: (v) => tafseer.doFetch(v),
    expandTafseer: (v) => tafseer.toggleExpanded(v.abs),
  };
  const onAction = useCallback((type, verse, idx) => actionsRef.current[type]?.(verse, idx), []);
  const registerEl = useCallback((abs, el) => {
    if (el) ayahElems.current[abs] = el;
    else delete ayahElems.current[abs];
  }, []);
  const setActiveWordEl = useCallback((el) => { audio.activeWordElRef.current = el; }, []);

  const favAyahKeys = useMemo(() => {
    const fav = saved.collections.find((c) => c.id === 'col_fav');
    return new Set((fav?.ayahs || []).map((a) => `${a.surah}:${a.ayah}`));
  }, [saved.collections]);

  // ══════════════ LIST VIEW ══════════════
  if (view === 'list' || !meta) {
    return (
      <>
        <QuranList
          list={list}
          listActions={listActions}
          lastRead={lastRead}
          saved={saved}
          onOpenSurah={openSurah}
          onOpenAyah={openAyah}
          onOpenJuz={openJuz}
          onPlaySurah={onPlaySurah}
          onPlayAyah={audio.playLooseAyah}
        />
        {toast && <div className="qr-toast" role="status">{toast}</div>}
      </>
    );
  }

  // ══════════════ READING VIEW ══════════════
  const playingVerse = audio.playingAyah ? verses.find((v) => v.abs === audio.playingAyah) : null;
  const playingRef = playingVerse ? `${activeSurah}:${playingVerse.vn}` : null;
  const seqPlaying = !!(audio.playingAyah && audio.isSequential);

  return (
    <Page className="qr-page qr-reader" style={{ '--qr-ar': arabicSize, '--qr-tr': transSize }}>
      <ReaderBar
        visible={barVisible}
        meta={meta}
        currentAyah={currentVn}
        progress={scrollPct}
        isPlaying={seqPlaying}
        playingRef={playingRef}
        speed={audio.playbackSpeed}
        autoScroll={autoScrollOn}
        onPlay={audio.toggleSequentialPlay}
        onPrev={audio.playPrevAyah}
        onNext={audio.playNextAyah}
        onPrevSurah={skipToPrevSurah}
        onNextSurah={skipToNextSurah}
        onSpeed={audio.cycleSpeed}
        onAutoScroll={() => setAutoScrollOn((v) => !v)}
        onOpenNavigator={() => setShowNavigator(true)}
        onOpenSettings={() => setShowSettings(true)}
      />

      <div className="qr-reading">
        <SurahBanner
          ref={bannerRef}
          meta={meta}
          lang={lang}
          isFavorite={saved.favoriteSurahs.includes(activeSurah)}
          isPlaying={seqPlaying}
          timingError={audio.timingError}
          onBack={closeReading}
          onToggleFavorite={() => saved.toggleSurahFavorite(activeSurah)}
          onPlay={audio.toggleSequentialPlay}
        />

        <ReaderToolbar
          showTrans={showTrans}
          showTafseer={tafseer.showTafseer}
          lang={lang}
          onToggleTrans={toggleGlobalTrans}
          onToggleTafseer={tafseer.toggleGlobal}
          onLang={setLangPref}
          onOpenNavigator={() => setShowNavigator(true)}
          onOpenSettings={() => setShowSettings(true)}
        />

        <div className="qr-ayahs">
          {visibleVerses.map((v, i) => {
            const isActive = audio.playingAyah === v.abs;
            const tafOn = tafseer.shouldShow(v.abs);
            return (
              <AyahCard
                key={v.abs}
                verse={v}
                idx={i}
                surah={activeSurah}
                isActive={isActive}
                activeWordIdx={isActive ? audio.activeWordIdx : -1}
                lang={lang}
                showTrans={shouldShowTrans(v.abs)}
                showTafseer={tafOn}
                tafseerEdition={tafseer.edition}
                tafseerText={tafOn ? tafseer.cache[v.abs] : undefined}
                tafseerError={tafOn ? tafseer.errors[v.abs] : undefined}
                tafseerExpanded={tafOn && tafseer.expanded.has(v.abs)}
                isBookmarked={saved.bookmarks.includes(`${activeSurah}:${v.vn}`)}
                isFavorited={favAyahKeys.has(`${activeSurah}:${v.vn}`)}
                menuOpen={openMenu === v.abs}
                onAction={onAction}
                registerEl={registerEl}
                setActiveWordEl={setActiveWordEl}
              />
            );
          })}
        </div>

        {visibleCount < verses.length && (
          <div ref={sentinelRef} className="qr-more">Loading more ayahs…</div>
        )}

        {visibleCount >= verses.length && <Ornament className="qr-end" />}

        <SurahPager surah={activeSurah} onOpen={openSurah} />
      </div>

      <SurahNavigator
        open={showNavigator}
        onClose={() => setShowNavigator(false)}
        meta={meta}
        onJump={jumpToAyah}
        onOpenSurah={openSurah}
      />

      <ReaderSettings
        open={showSettings}
        onClose={() => setShowSettings(false)}
        arabicSize={arabicSize}
        transSize={transSize}
        onArabicSize={saveArabicSize}
        onTransSize={saveTransSize}
        lang={lang}
        onLang={setLangPref}
        showTrans={showTrans}
        onToggleTrans={toggleGlobalTrans}
        showTafseer={tafseer.showTafseer}
        onToggleTafseer={tafseer.toggleGlobal}
        tafseerEdition={tafseer.edition}
        onTafseerEdition={tafseer.changeEdition}
        speed={audio.playbackSpeed}
        onSpeed={audio.setPlaybackSpeed}
        autoScroll={autoScrollOn}
        onAutoScroll={setAutoScrollOn}
      />

      <CollectionSheet
        target={saveToCollectionAyah}
        collections={saved.collections}
        onSave={saved.addAyahToCollection}
        onCreate={saved.createCollection}
        onClose={() => setSaveToCollectionAyah(null)}
      />

      {toast && <div className="qr-toast" role="status">{toast}</div>}
    </Page>
  );
}
