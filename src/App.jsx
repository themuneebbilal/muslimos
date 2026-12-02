import React, { Suspense, lazy, useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar, TabBar, TopBar, PAGE_TITLES } from './components/shell/Navigation';
import HomePage from './components/HomePage';
import AudioPlayer from './components/AudioPlayer';
import ErrorBoundary from './components/ErrorBoundary';
import { calculatePrayerTimes } from './utils/prayerCalc';
import audioManager from './utils/audioManager';
import { getSurahAudioUrl } from './utils/quranAudio';
import { logError } from './utils/logger';
import { safeGetItem, safeRemoveItem, safeSetItem } from './utils/safeStorage';
import { EMPTY_ROUTE, parseHash, routeToHash } from './utils/router';
import './styles/ritual-pages.css';

const QuranReader = lazy(() => import('./components/QuranReader'));
const Worship = lazy(() => import('./components/Worship'));
const HadithPage = lazy(() => import('./components/HadithPage'));
const HadithCollection = lazy(() => import('./components/HadithCollection'));
const LearnPage = lazy(() => import('./components/LearnPage'));
const GuideReader = lazy(() => import('./components/GuideReader'));
const PrayerTimesPage = lazy(() => import('./components/PrayerTimesPage'));
const SettingsPage = lazy(() => import('./components/SettingsPage'));
const AboutPage = lazy(() => import('./components/AboutPage'));
const Qibla = lazy(() => import('./components/Qibla'));
const JournalPage = lazy(() => import('./components/JournalPage'));
const IslamicCalendarPage = lazy(() => import('./components/IslamicCalendarPage'));

// Keep common pages warm, but avoid dragging the heaviest screens into startup.
function preloadCommonChunks() {
  import('./components/Worship');
  import('./components/HadithPage');
  import('./components/LearnPage');
  import('./components/SettingsPage');
  import('./components/AboutPage');
  import('./components/Qibla');
  import('./components/JournalPage');
  import('./components/IslamicCalendarPage');
}

const RECITERS = [
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', ayahBitrate: 128, surahBitrate: 128 },
  { id: 'ar.abdurrahmaansudais', name: 'Abdul Rahman Al-Sudais', ayahBitrate: 64, surahBitrate: null },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit Murattal', ayahBitrate: 64, surahBitrate: 128 },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', ayahBitrate: 128, surahBitrate: null },
];

function RouteFallback() {
  return (
    <div className="ui-page" aria-busy="true" style={{ paddingTop: 40 }}>
      <div className="ui-skeleton" style={{ height: 44, width: '40%', marginBottom: 16 }} />
      <div className="ui-skeleton" style={{ height: 18, width: '60%', marginBottom: 32 }} />
      <div className="ui-skeleton" style={{ height: 220, borderRadius: 22 }} />
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => parseHash());
  const page = route.page;
  const activeCollection = route.collection;
  const activeGuide = route.guide;
  const [location, setLocation] = useState({
    lat: 31.5204, lng: 74.3587, tz: 5, label: 'Lahore (default)', city: 'Lahore, Pakistan', accuracy: null
  });
  const [calcMethodIdx, setCalcMethodIdx] = useState(() =>
    parseInt(safeGetItem('mos_calc', '0'), 10)
  );

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [requestedSurahOpen, setRequestedSurahOpen] = useState(() => (
    route.page === 'quran' && route.surah ? { surah: route.surah, ayah: route.ayah, revision: Date.now() } : null
  ));

  // Audio state
  const [audioState, setAudioState] = useState(audioManager.getState());
  const [reciter, setReciter] = useState(() =>
    safeGetItem('mos_reciter', 'ar.alafasy')
  );
  const [ayahAutoplay, setAyahAutoplay] = useState(() =>
    safeGetItem('mos_ayahAutoplay', 'true') !== 'false'
  );

  // Theme state
  const [theme, setTheme] = useState(() =>
    safeGetItem('mos_theme', 'light')
  );
  const drawerOpenRef = useRef(drawerOpen);
  useEffect(() => { drawerOpenRef.current = drawerOpen; }, [drawerOpen]);

  const applyRoute = useCallback((next, { scroll = true } = {}) => {
    setRoute(next);
    if (next.page === 'quran' && next.surah) {
      setRequestedSurahOpen({ surah: next.surah, ayah: next.ayah, revision: Date.now() });
    }
    if (scroll) window.scrollTo({ top: 0 });
  }, []);

  // Single entry point for moving between screens. Pushes a history entry so
  // the browser and Android back button walk back through screens.
  const go = useCallback((partial, { replace = false, scroll = true } = {}) => {
    const next = { ...EMPTY_ROUTE, ...partial };
    const hash = routeToHash(next);
    const currentHash = window.location.hash || '#/';
    setDrawerOpen(false);
    if (hash !== currentHash) {
      // Opening the drawer adds a history entry; navigating from it replaces that entry.
      const useReplace = replace || window.history.state?.mosDrawer;
      if (useReplace) window.history.replaceState({ mosApp: true }, '', hash);
      else window.history.pushState({ mosApp: true }, '', hash);
    }
    applyRoute(parseHash(hash), { scroll });
  }, [applyRoute]);

  const applyTheme = useCallback((mode) => {
    if (mode === 'auto') {
      const times = calculatePrayerTimes(location.lat, location.lng, location.tz, calcMethodIdx);
      const now = new Date();
      const utcH = now.getUTCHours() + now.getUTCMinutes() / 60;
      const nowH = ((utcH + location.tz) % 24 + 24) % 24;
      const ishaH = times.Isha % 24;
      const fajrH = times.Fajr % 24;
      const isDark = nowH >= ishaH || nowH < fajrH;
      document.body.classList.toggle('dark-mode', isDark);
    } else {
      document.body.classList.toggle('dark-mode', mode === 'dark');
    }
  }, [location, calcMethodIdx]);

  useEffect(() => {
    applyTheme(theme);
    if (theme === 'auto') {
      const interval = setInterval(() => applyTheme('auto'), 60000);
      return () => clearInterval(interval);
    }
  }, [theme, applyTheme]);

  function handleThemeChange(t) {
    setTheme(t);
    safeSetItem('mos_theme', t);
  }

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            tz: -new Date().getTimezoneOffset() / 60,
            label: 'Live location',
            city: null,
            accuracy: pos.coords.accuracy,
          });
        },
        () => {},
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, []);

  useEffect(() => {
    return audioManager.subscribe(setAudioState);
  }, []);

  // Warm common routes only when the device profile can afford it.
  useEffect(() => {
    if (document.documentElement.classList.contains('lite-effects') || navigator.connection?.saveData) return undefined;

    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(preloadCommonChunks, { timeout: 2500 });
      return () => window.cancelIdleCallback?.(id);
    }

    const timeoutId = window.setTimeout(preloadCommonChunks, 2500);
    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (!window.history.state?.mosApp) {
      window.history.replaceState({ mosApp: true }, '', window.location.hash || '#/');
    }
    function handlePopState() {
      if (drawerOpenRef.current) {
        setDrawerOpen(false);
        return;
      }
      applyRoute(parseHash());
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyRoute]);

  // The Quran reader opens and closes surahs itself; keep the address in step
  // without asking it to reopen what it already shows.
  const syncReaderRoute = useCallback((surah) => {
    const next = { ...EMPTY_ROUTE, page: 'quran', surah: surah || null };
    const hash = routeToHash(next);
    if (hash !== (window.location.hash || '#/')) {
      window.history.pushState({ mosApp: true }, '', hash);
    }
    setRoute(parseHash(hash));
  }, []);

  function handleNavigate(newPage) {
    go({ page: newPage });
  }

  function handleCalcMethodChange(idx) {
    setCalcMethodIdx(idx);
    safeSetItem('mos_calc', idx);
  }

  function toggleCalcMethod() {
    handleCalcMethodChange((calcMethodIdx + 1) % 4);
  }

  function openQuranSurah(num, shouldPushHistory = true, ayah = null) {
    go({ page: 'quran', surah: num, ayah }, { replace: !shouldPushHistory });
  }

  async function startSurahPlayback(num, requestedReciter = reciter) {
    try {
      const src = await getSurahAudioUrl(requestedReciter, num, RECITERS);
      await audioManager.playSource({
        playbackMode: 'surah',
        src,
        reciter: requestedReciter,
        currentSurah: num,
        onEnded: () => {
          if (num < 114) {
            openQuranSurah(num + 1, false);
            startSurahPlayback(num + 1, requestedReciter);
          } else {
            audioManager.stop();
          }
        },
      });
      safeSetItem('mos_audio_surah', String(num));
    } catch (error) {
      logError('audio:startSurahPlayback', error, { surah: num, requestedReciter });
    }
  }

  function handlePlaySurah(num) {
    openQuranSurah(num);
    startSurahPlayback(num);
  }

  function handlePlayPause() {
    audioManager.toggle();
  }

  function handleCloseAudio() {
    audioManager.stop();
    safeRemoveItem('mos_audio_surah');
  }

  function handleNextSurah() {
    if (audioState.playbackMode === 'ayah') {
      window.__mosQuranReaderControls?.nextAyah?.();
      return;
    }
    if (audioState.currentSurah < 114) {
      openQuranSurah(audioState.currentSurah + 1, false);
      startSurahPlayback(audioState.currentSurah + 1);
    }
  }

  function handlePrevSurah() {
    if (audioState.playbackMode === 'ayah') {
      window.__mosQuranReaderControls?.prevAyah?.();
      return;
    }
    if (audioState.currentSurah > 1) {
      openQuranSurah(audioState.currentSurah - 1, false);
      startSurahPlayback(audioState.currentSurah - 1);
    }
  }

  function handleReciterChange(r) {
    setReciter(r);
    safeSetItem('mos_reciter', r);
  }

  function handleAyahAutoplayChange(enabled) {
    setAyahAutoplay(enabled);
    safeSetItem('mos_ayahAutoplay', String(enabled));
  }

  const handleOpenCollection = (id) => go({ page: 'hadith', collection: id });
  const handleOpenGuide = (id) => go({ page: 'learn', guide: id });
  const handleOpenQibla = () => go({ page: 'qibla' });
  const handleOpenSettings = () => go({ page: 'settings' });
  const handleOpenAbout = () => go({ page: 'about' });
  const handleOpenCalendar = () => go({ page: 'calendar' });
  const handleOpenJournal = () => go({ page: 'journal' });

  useEffect(() => {
    if (audioState.playbackMode === 'surah' && audioState.currentSurah) {
      safeSetItem('mos_audio_surah', String(audioState.currentSurah));
      return;
    }
    safeRemoveItem('mos_audio_surah');
  }, [audioState.playbackMode, audioState.currentSurah]);

  function handleOpenDrawer() {
    window.history.pushState({ mosApp: true, mosDrawer: true }, '', window.location.hash || '#/');
    setDrawerOpen(true);
  }

  function handleCloseDrawer() {
    if (window.history.state?.mosDrawer) window.history.back();
    else setDrawerOpen(false);
  }

  const hasAudio = (!!audioState.sourceUrl || audioState.isPlaying) && !!audioState.currentSurah;
  const renderWithBoundary = (context, node) => (
    <ErrorBoundary context={context}>
      {node}
    </ErrorBoundary>
  );

  const goBack = () => {
    if (route.collection) go({ page: 'hadith' });
    else if (route.guide) go({ page: 'learn' });
    else if (window.history.length > 1 && window.history.state?.mosApp) window.history.back();
    else go({ page: 'home' });
  };
  const backHome = () => go({ page: 'home' });

  return (
    <div className={`ui-shell${hasAudio ? ' has-audio' : ''}`}>
      <Sidebar
        open={drawerOpen}
        onClose={handleCloseDrawer}
        activePage={page}
        onNavigate={handleNavigate}
        location={location}
        calcMethodIdx={calcMethodIdx}
        theme={theme}
        onThemeChange={handleThemeChange}
      />

      <main className="ui-main">
        <TopBar
          page={page}
          title={PAGE_TITLES[page] || 'MuslimOS'}
          onBack={goBack}
          onOpenMenu={handleOpenDrawer}
        />

        {page === 'home' && renderWithBoundary('HomePage', <HomePage location={location} calcMethodIdx={calcMethodIdx} onNavigate={handleNavigate} onOpenSurah={(n, a) => openQuranSurah(n, true, a)} />)}
        {page !== 'home' && (
          <Suspense fallback={<RouteFallback />}>
            {page === 'prayers' && renderWithBoundary('PrayerTimesPage', <PrayerTimesPage location={location} calcMethodIdx={calcMethodIdx} onNavigate={handleNavigate} onCalcMethodChange={handleCalcMethodChange} onBack={backHome} />)}
            {page === 'quran' && renderWithBoundary('QuranReader', <QuranReader onPlaySurah={handlePlaySurah} reciter={reciter} reciters={RECITERS} ayahAutoplayEnabled={ayahAutoplay} requestedSurahOpen={requestedSurahOpen} routeSurah={route.surah} onReaderRoute={syncReaderRoute} />)}
            {page === 'worship' && renderWithBoundary('Worship', <Worship onOpenQuranRef={(surah, ayah) => openQuranSurah(surah, true, ayah)} />)}
            {page === 'hadith' && !activeCollection && (
              renderWithBoundary('HadithPage', <HadithPage onOpenCollection={handleOpenCollection} />)
            )}
            {page === 'hadith' && activeCollection && (
              renderWithBoundary('HadithCollection', <HadithCollection
                collectionId={activeCollection}
                onBack={() => go({ page: 'hadith' })}
              />)
            )}
            {page === 'learn' && !activeGuide && (
              renderWithBoundary('LearnPage', <LearnPage onOpenGuide={handleOpenGuide} onBack={backHome} />)
            )}
            {page === 'learn' && activeGuide && (
              renderWithBoundary('GuideReader', <GuideReader guideId={activeGuide} onBack={() => go({ page: 'learn' })} onOpenGuide={handleOpenGuide} />)
            )}
            {page === 'qibla' && renderWithBoundary('QiblaPage', <Qibla location={location} onBack={backHome} />)}
            {page === 'settings' && (
              renderWithBoundary('SettingsPage', <SettingsPage
                onBack={backHome}
                calcMethodIdx={calcMethodIdx}
                onToggleCalcMethod={toggleCalcMethod}
                onCalcMethodChange={handleCalcMethodChange}
                theme={theme}
                onThemeChange={handleThemeChange}
                reciter={reciter}
                reciters={RECITERS}
                onReciterChange={handleReciterChange}
                ayahAutoplay={ayahAutoplay}
                onAyahAutoplayChange={handleAyahAutoplayChange}
                onOpenAbout={handleOpenAbout}
              />)
            )}
            {page === 'about' && (
              renderWithBoundary('AboutPage', <AboutPage onBack={backHome} />)
            )}
            {page === 'journal' && (
              renderWithBoundary('JournalPage', <JournalPage onBack={backHome} />)
            )}
            {page === 'calendar' && (
              renderWithBoundary('IslamicCalendarPage', <IslamicCalendarPage location={location} onBack={backHome} />)
            )}
          </Suspense>
        )}
      </main>

      {hasAudio && (
        <AudioPlayer
          currentSurah={audioState.currentSurah}
          isPlaying={audioState.isPlaying}
          progress={audioState.currentTime}
          duration={audioState.duration}
          playbackMode={audioState.playbackMode}
          onPlayPause={handlePlayPause}
          onClose={handleCloseAudio}
          onNext={handleNextSurah}
          onPrev={handlePrevSurah}
          onSeek={(nextTime) => audioManager.seekTo(nextTime)}
          onOpenSurah={() => openQuranSurah(audioState.currentSurah)}
          reciter={reciter}
          reciters={RECITERS}
        />
      )}
      <TabBar
        activePage={page}
        onNavigate={handleNavigate}
        onOpenMore={drawerOpen ? handleCloseDrawer : handleOpenDrawer}
        moreOpen={drawerOpen}
      />
    </div>
  );
}
