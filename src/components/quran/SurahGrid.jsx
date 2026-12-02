import React, { memo } from 'react';
import { IconBookmark, IconBookmarkFilled, IconPlay } from '../Icons';
import { cx } from '../ui';
import StarMedallion from './StarMedallion';
import { SURAH_TEXT, surahMeaning } from './searchIndex';

export const SurahCard = memo(function SurahCard({ surah: s, isFavorite, isCurrent, onOpen, onToggleFavorite, onPlay }) {
  const hasText = !!SURAH_TEXT[s.n];
  return (
    <div className={cx('qr-surah', !hasText && 'is-disabled', isCurrent && 'is-current')}>
      <button type="button" className="qr-surah-main" onClick={() => hasText && onOpen(s.n)} disabled={!hasText}>
        <StarMedallion>{s.n}</StarMedallion>
        <span className="qr-surah-text">
          <span className="qr-surah-name">{s.nm}</span>
          {surahMeaning(s) && <span className="qr-surah-mn" title={s.mn}>{s.mn}</span>}
          <span className="qr-surah-meta ui-tabular">{s.v} ayahs · {s.type}</span>
        </span>
      </button>
      <div className="qr-surah-side">
        <span className="qr-surah-ar" lang="ar" dir="rtl">{s.ar}</span>
        <div className="qr-surah-actions">
          {hasText && (
            <button
              type="button"
              className={cx('qr-mini', isFavorite && 'is-on')}
              onClick={() => onToggleFavorite(s.n)}
              aria-pressed={isFavorite}
              aria-label={`${isFavorite ? 'Remove' : 'Save'} ${s.nm} ${isFavorite ? 'from' : 'to'} favorites`}
              title={isFavorite ? 'Saved' : 'Save surah'}
            >
              {isFavorite ? <IconBookmarkFilled size={15} /> : <IconBookmark size={15} />}
            </button>
          )}
          {hasText && onPlay && (
            <button type="button" className="qr-mini" onClick={() => onPlay(s.n)} aria-label={`Play ${s.nm}`} title="Play recitation">
              <IconPlay size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

export default function SurahGrid({ surahs, favoriteSurahs, currentSurah, onOpen, onToggleFavorite, onPlay }) {
  return (
    <div className="qr-surah-grid">
      {surahs.map((s) => (
        <SurahCard
          key={s.n}
          surah={s}
          isFavorite={favoriteSurahs.includes(s.n)}
          isCurrent={currentSurah === s.n}
          onOpen={onOpen}
          onToggleFavorite={onToggleFavorite}
          onPlay={onPlay}
        />
      ))}
    </div>
  );
}
