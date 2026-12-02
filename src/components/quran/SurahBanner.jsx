import React, { forwardRef } from 'react';
import { Hero, IconButton } from '../ui';
import { IconBack, IconBookmark, IconBookmarkFilled, IconPause, IconPlay } from '../Icons';
import { BISMILLAH_AR, BISMILLAH_EN, BISMILLAH_UR, surahMeaning } from './searchIndex';

/** Calm surah header: the one hero on the reading screen. Keeps class `surah-banner`. */
const SurahBanner = forwardRef(function SurahBanner({
  meta,
  lang,
  isFavorite,
  isPlaying,
  timingError,
  onBack,
  onToggleFavorite,
  onPlay,
}, ref) {
  const showBismillah = meta.n !== 1 && meta.n !== 9;
  return (
    <div ref={ref} className="qr-banner-wrap">
    <Hero className="surah-banner qr-banner">
      <div className="qr-banner-top">
        <IconButton label="Back to surahs" className="qr-banner-back" onClick={onBack}>
          <IconBack size={18} />
        </IconButton>
        <span className="qr-banner-eyebrow ui-tabular">Surah {meta.n} · {meta.type} · {meta.v} ayahs</span>
        <IconButton
          label={isFavorite ? 'Remove from favourite surahs' : 'Save to favourite surahs'}
          className="qr-banner-icon"
          active={isFavorite}
          onClick={onToggleFavorite}
        >
          {isFavorite ? <IconBookmarkFilled size={18} /> : <IconBookmark size={18} />}
        </IconButton>
      </div>

      <div className="qr-banner-names">
        <div className="qr-banner-ar" lang="ar" dir="rtl">{meta.ar}</div>
        <h1 className="qr-banner-en">{meta.nm}</h1>
        {surahMeaning(meta) && <div className="qr-banner-mn">{meta.mn}</div>}
      </div>

      {showBismillah && (
        <div className="qr-bismillah">
          <div className="qr-bismillah-line">
            <span className="qr-bismillah-rule" aria-hidden="true" />
            <div className="qr-bismillah-ar" lang="ar" dir="rtl">{BISMILLAH_AR}</div>
            <span className="qr-bismillah-rule" aria-hidden="true" />
          </div>
          <div className="qr-bismillah-tr" dir={lang === 'ur' ? 'rtl' : undefined}>
            {lang === 'ur' ? BISMILLAH_UR : BISMILLAH_EN}
          </div>
        </div>
      )}

      <div className="qr-banner-actions">
        <button type="button" className="qr-banner-play" onClick={onPlay}>
          {isPlaying ? <IconPause size={16} /> : <IconPlay size={16} />}
          {isPlaying ? 'Pause' : 'Listen ayah by ayah'}
        </button>
      </div>
      {timingError && (
        <div className="qr-banner-note">Live word timing is unavailable for this reciter right now.</div>
      )}
    </Hero>
    </div>
  );
});

export default SurahBanner;
