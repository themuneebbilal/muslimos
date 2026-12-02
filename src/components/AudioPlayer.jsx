import React from 'react';
import SURAHS_META from '../data/surahMeta';
import { IconPlay, IconPause, IconClose, IconSkipBack, IconSkipForward } from './Icons';
import { IconButton } from './ui';
import '../styles/pages/audio.css';

function formatDur(s) {
  if (!s || Number.isNaN(s) || !Number.isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec < 10 ? '0' : ''}${sec}`;
}

/**
 * Floating mini player. Sits above the mobile tab bar and docks to the
 * bottom-right of the content area on desktop. The root keeps the
 * `audio-bar` class (tests and older styles look for it).
 */
export default function AudioPlayer({
  currentSurah,
  isPlaying,
  progress,
  duration,
  playbackMode = 'surah',
  onPlayPause,
  onClose,
  onNext,
  onPrev,
  onSeek,
  onOpenSurah,
  reciter,
  reciters,
}) {
  if (!currentSurah) return null;

  const meta = SURAHS_META.find((s) => s.n === currentSurah);
  const reciterInfo = reciters?.find((r) => r.id === reciter);
  const ayahMode = playbackMode === 'ayah';
  const unit = ayahMode ? 'ayah' : 'surah';
  const total = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const current = Math.min(Math.max(0, progress || 0), total || 0);
  const pct = total ? (current / total) * 100 : 0;
  const prevDisabled = !ayahMode && currentSurah <= 1;
  const nextDisabled = !ayahMode && currentSurah >= 114;
  const title = meta?.nm || `Surah ${currentSurah}`;

  return (
    <div className="audio-bar ap-player" role="region" aria-label="Quran audio player">
      <div className="ap-card">
        <div className="ap-top">
          <button
            type="button"
            className="ap-info"
            onClick={onOpenSurah}
            disabled={!onOpenSurah}
            aria-label={`Open ${title}`}
          >
            <span className="ap-medallion ui-tabular" aria-hidden="true">{currentSurah}</span>
            <span className="ap-text">
              <span className="ap-title">
                {title}
                {meta?.ar && <span className="ap-title-ar" lang="ar">{meta.ar}</span>}
              </span>
              <span className="ap-sub">
                {reciterInfo?.name || 'Recitation'}
                <span className="ap-sub-sep" aria-hidden="true"> · </span>
                {ayahMode ? 'Verse by verse' : 'Full surah'}
              </span>
            </span>
          </button>

          <div className="ap-controls">
            <IconButton
              label={`Previous ${unit}`}
              variant="ghost"
              className="ap-btn"
              onClick={onPrev}
              disabled={prevDisabled}
            >
              <IconSkipBack size={16} />
            </IconButton>
            <button
              type="button"
              className="ap-play"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              title={isPlaying ? 'Pause' : 'Play'}
              onClick={onPlayPause}
            >
              {isPlaying ? <IconPause size={18} /> : <IconPlay size={18} />}
            </button>
            <IconButton
              label={`Next ${unit}`}
              variant="ghost"
              className="ap-btn"
              onClick={onNext}
              disabled={nextDisabled}
            >
              <IconSkipForward size={16} />
            </IconButton>
            <IconButton label="Close player" variant="ghost" className="ap-btn ap-close" onClick={onClose}>
              <IconClose size={16} />
            </IconButton>
          </div>
        </div>

        <div className="ap-seek">
          <span className="ap-time ui-tabular">{formatDur(current)}</span>
          <input
            type="range"
            className="ap-range"
            min={0}
            max={total || 1}
            step={1}
            value={total ? current : 0}
            disabled={!total}
            onChange={(e) => onSeek?.(Number(e.target.value))}
            aria-label={`Seek within ${ayahMode ? 'this ayah' : title}`}
            aria-valuetext={`${formatDur(current)} of ${formatDur(total)}`}
            style={{ '--ap-pct': `${pct}%` }}
          />
          <span className="ap-time ui-tabular">{formatDur(total)}</span>
        </div>
      </div>
    </div>
  );
}
