// Ayah-by-ayah audio, sequential playback, verse timing sync and karaoke
// word highlighting. Behaviour is unchanged from the original QuranReader.
import { useEffect, useRef, useState } from 'react';
import audioManager from '../../utils/audioManager';
import { ayahAudioUrl } from '../../utils/quranAudio';
import { findSegmentIndex, findTimingIndex, getSurahTimingData } from '../../utils/quranTiming';
import { getAbsoluteAyahNumber } from '../../utils/ayahMapping';
import { tokenizeArabicWords, resolveHighlightIndex, wordIndexFromSegment } from './searchIndex';

export default function useAyahAudio({
  view,
  activeSurah,
  verses,
  reciter,
  reciters,
  ayahAutoplayEnabled,
  visibleCount,
  setVisibleCount,
  ayahElems,
  showToast,
}) {
  const [audioState, setAudioState] = useState(audioManager.getState());
  const [playingAyah, setPlayingAyah] = useState(null);
  const [isSequential, setIsSequential] = useState(false);
  const [seqIndex, setSeqIndex] = useState(-1);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [surahTimings, setSurahTimings] = useState([]);
  const [timingError, setTimingError] = useState('');
  const [activeWordIdx, setActiveWordIdx] = useState(-1);
  const activeWordElRef = useRef(null);
  const isSeqRef = useRef(false);
  const seqIdxRef = useRef(-1);
  const preloadRefs = useRef([]);

  useEffect(() => audioManager.subscribe(setAudioState), []);
  useEffect(() => { isSeqRef.current = isSequential; }, [isSequential]);
  useEffect(() => { seqIdxRef.current = seqIndex; }, [seqIndex]);
  useEffect(() => { audioManager.setPlaybackRate(playbackSpeed); }, [playbackSpeed]);

  // Verse timing data for the active surah and reciter.
  useEffect(() => {
    if (view !== 'read' || !activeSurah) return undefined;
    let cancelled = false;
    getSurahTimingData(activeSurah, reciter)
      .then((timings) => {
        if (!cancelled) { setSurahTimings(timings); setTimingError(''); }
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn('[QuranReader] Falling back to estimated verse timing', err);
          setSurahTimings([]);
          setTimingError(err.message || 'Timing unavailable');
        }
      });
    return () => { cancelled = true; };
  }, [view, activeSurah, reciter]);

  // Preload the next two ayahs.
  useEffect(() => {
    preloadRefs.current.forEach((audio) => audio?.pause?.());
    preloadRefs.current = [];
    if (view !== 'read' || !activeSurah || verses.length === 0 || visibleCount === 0) return undefined;

    const startIndex = Math.max(seqIndex, 0);
    const nextVerses = verses.slice(startIndex + 1, startIndex + 3);
    preloadRefs.current = nextVerses.map((verse) => {
      const preloadAudio = new Audio();
      preloadAudio.preload = 'auto';
      preloadAudio.src = ayahAudioUrl(reciter, verse.abs, reciters);
      return preloadAudio;
    });
    return () => {
      preloadRefs.current.forEach((audio) => audio?.pause?.());
      preloadRefs.current = [];
    };
  }, [view, activeSurah, reciter, reciters, verses, seqIndex, visibleCount === 0]);

  // Keep the playing ayah in view.
  useEffect(() => {
    if (playingAyah && ayahElems.current[playingAyah]) {
      ayahElems.current[playingAyah].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [playingAyah]);

  // Derive playing ayah and active word from the audio position.
  useEffect(() => {
    if (!activeSurah) {
      setActiveWordIdx(-1);
      if (audioState.playbackMode !== 'ayah') setPlayingAyah(null);
      return;
    }

    const effectiveTimings = surahTimings.length
      ? surahTimings
      : (
        audioState.playbackMode === 'surah' &&
        audioState.currentSurah === activeSurah &&
        audioState.duration > 0 &&
        verses.length > 0
      )
        ? verses.map((verse, index) => {
            const slice = (audioState.duration * 1000) / verses.length;
            return {
              verseKey: `${activeSurah}:${verse.vn}`,
              timestampFrom: Math.round(index * slice),
              timestampTo: Math.round((index + 1) * slice),
              segments: [],
            };
          })
        : [];

    if (!effectiveTimings.length) {
      setActiveWordIdx(-1);
      if (audioState.playbackMode !== 'ayah') setPlayingAyah(null);
      return;
    }

    if (audioState.playbackMode === 'surah' && audioState.currentSurah === activeSurah) {
      const positionMs = Math.max(0, Math.round(audioState.currentTime * 1000));
      const verseIdx = findTimingIndex(effectiveTimings, positionMs);
      const verseTiming = effectiveTimings[verseIdx];
      const [surahNum, ayahNum] = (verseTiming?.verseKey || '').split(':').map(Number);

      if (surahNum === activeSurah && ayahNum) {
        const abs = getAbsoluteAyahNumber(surahNum, ayahNum);
        const verse = verses.find((item) => item.abs === abs);
        const { spokenIndices } = tokenizeArabicWords(verse?.ar || '');
        setPlayingAyah(abs);

        if (verseTiming?.segments?.length && spokenIndices.length) {
          const segIdx = findSegmentIndex(verseTiming.segments, positionMs);
          setActiveWordIdx(resolveHighlightIndex(spokenIndices, wordIndexFromSegment(verseTiming, segIdx, spokenIndices.length)));
        } else {
          setActiveWordIdx(-1);
        }
      }
      return;
    }

    if (audioState.playbackMode === 'ayah' && audioState.currentAyahAbs) {
      if (!audioState.isPlaying) {
        setPlayingAyah(null);
        setActiveWordIdx(-1);
        return;
      }
      const verse = verses.find((item) => item.abs === audioState.currentAyahAbs);
      const { spokenIndices } = tokenizeArabicWords(verse?.ar || '');
      const verseTiming = effectiveTimings.find((item) => item.verseKey === audioState.currentVerseKey);
      setPlayingAyah(audioState.currentAyahAbs);

      if (verseTiming?.segments?.length && spokenIndices.length) {
        const positionMs = Math.max(0, Math.round(audioState.currentTime * 1000) + verseTiming.timestampFrom);
        const segIdx = findSegmentIndex(verseTiming.segments, positionMs);
        setActiveWordIdx(resolveHighlightIndex(spokenIndices, wordIndexFromSegment(verseTiming, segIdx, spokenIndices.length)));
      } else {
        setActiveWordIdx(-1);
      }
      return;
    }

    if (audioState.playbackMode !== 'ayah') setPlayingAyah(null);
  }, [
    activeSurah,
    audioState.currentAyahAbs,
    audioState.currentSurah,
    audioState.currentTime,
    audioState.currentVerseKey,
    audioState.duration,
    audioState.isPlaying,
    audioState.playbackMode,
    surahTimings,
    verses,
  ]);

  // Karaoke: keep the active word in the centre third of the screen.
  useEffect(() => {
    if (activeWordIdx < 0 || !activeWordElRef.current) return;
    const el = activeWordElRef.current;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    if (rect.top < vh / 3 || rect.bottom > (vh * 2) / 3) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeWordIdx]);

  // Reset when the surah changes.
  useEffect(() => {
    if (
      audioState.playbackMode === 'ayah' ||
      (audioState.playbackMode === 'surah' && audioState.currentSurah && audioState.currentSurah !== activeSurah)
    ) {
      audioManager.stop();
    }
    setPlayingAyah(null);
    setIsSequential(false);
    setSeqIndex(-1);
    setActiveWordIdx(-1);
    setSurahTimings([]);
    setTimingError('');
  }, [activeSurah]);

  function stopAudio() {
    audioManager.stop();
    setPlayingAyah(null);
    setIsSequential(false);
    setSeqIndex(-1);
  }

  async function playAtIndex(idx) {
    const v = verses[idx];
    if (!v) return;
    const url = ayahAudioUrl(reciter, v.abs, reciters);
    try {
      await audioManager.playSource({
        playbackMode: 'ayah',
        src: url,
        reciter,
        currentSurah: activeSurah,
        currentAyahAbs: v.abs,
        currentVerseKey: `${activeSurah}:${v.vn}`,
        playbackRate: playbackSpeed,
        onEnded: () => {
          if (isSeqRef.current) {
            const next = seqIdxRef.current + 1;
            if (next < verses.length) playAtIndex(next);
            else stopAudio();
          } else {
            stopAudio();
          }
        },
        onError: () => showToast('Audio unavailable'),
      });
      setSeqIndex(idx);
    } catch {}
    if (idx >= visibleCount) setVisibleCount(idx + 5);
  }

  function playSingleAyah(verse, idx) {
    setIsSequential(ayahAutoplayEnabled);
    if (audioState.playbackMode === 'ayah' && audioState.currentAyahAbs === verse.abs) {
      if (audioState.isPlaying) audioManager.pause();
      else audioManager.resume();
      return;
    }
    playAtIndex(idx);
  }

  function playFrom(idx) {
    setIsSequential(true);
    playAtIndex(idx);
  }

  function toggleSequentialPlay() {
    if (audioState.playbackMode === 'ayah' && isSequential && playingAyah) {
      if (audioState.isPlaying) audioManager.pause();
      else audioManager.resume();
    } else {
      setIsSequential(true);
      playAtIndex(seqIndex >= 0 && seqIndex < verses.length ? seqIndex : 0);
    }
  }

  function cycleSpeed() {
    const speeds = [0.75, 1, 1.25];
    const i = speeds.indexOf(playbackSpeed);
    setPlaybackSpeed(speeds[(i + 1) % speeds.length]);
  }

  function playPrevAyah() {
    if (seqIndex > 0) playFrom(seqIndex - 1);
    else playFrom(0); // go to surah start
  }

  function playNextAyah() {
    if (seqIndex < verses.length - 1) playFrom(seqIndex + 1);
    else stopAudio();
  }

  /** Plays a single ayah from anywhere (e.g. a search result), outside the reader. */
  async function playLooseAyah({ surah, ayah, abs }) {
    try {
      await audioManager.playSource({
        playbackMode: 'ayah',
        src: ayahAudioUrl(reciter, abs, reciters),
        reciter,
        currentSurah: surah,
        currentAyahAbs: abs,
        currentVerseKey: `${surah}:${ayah}`,
        playbackRate: playbackSpeed,
        onEnded: () => audioManager.stop(),
        onError: () => showToast('Audio unavailable'),
      });
    } catch {}
  }

  /** Called when leaving the reader. */
  function releaseOnClose() {
    if (audioState.playbackMode === 'ayah') audioManager.stop();
    setPlayingAyah(null);
    setIsSequential(false);
  }

  return {
    audioState,
    playingAyah,
    isSequential,
    seqIndex,
    playbackSpeed,
    setPlaybackSpeed,
    cycleSpeed,
    timingError,
    activeWordIdx,
    activeWordElRef,
    playAtIndex,
    playFrom,
    playSingleAyah,
    toggleSequentialPlay,
    playPrevAyah,
    playNextAyah,
    stopAudio,
    playLooseAyah,
    releaseOnClose,
  };
}
