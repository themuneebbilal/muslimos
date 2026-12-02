import React, { useMemo } from 'react';
import { Hero, Progress } from '../ui';
import { IconForward } from '../Icons';
import { getKhatmData } from '../../utils/khatmTracker';
import { SURAH_BY_NUM, SURAH_TEXT, surahMeaning } from './searchIndex';

/** The one hero on the list screen: resume where you left off (or begin). */
export default function ContinueReadingCard({ lastRead, onContinue }) {
  const khatm = useMemo(() => getKhatmData(), [lastRead]);
  const hasLast = !!(lastRead && SURAH_TEXT[lastRead.surah]);
  const surahNum = hasLast ? lastRead.surah : 1;
  const ayah = hasLast ? (lastRead.ayah || 1) : 1;
  const meta = SURAH_BY_NUM[surahNum];
  if (!meta) return null;
  const pct = meta.v ? ayah / meta.v : 0;

  return (
    <Hero className="qr-continue">
      <button type="button" className="qr-continue-btn" onClick={() => onContinue(surahNum, ayah)}>
        <span className="qr-continue-copy">
          <span className="qr-continue-eyebrow">{hasLast ? 'Continue reading' : 'Begin reading'}</span>
          <span className="qr-continue-title">{lastRead?.name || meta.nm}</span>
          <span className="qr-continue-sub ui-tabular">
            {surahMeaning(meta) ? `${meta.mn} · ` : ''}Ayah {ayah} of {meta.v}
          </span>
        </span>
        <span className="qr-continue-ar" lang="ar" dir="rtl">{meta.ar}</span>
        <span className="qr-continue-go" aria-hidden="true"><IconForward size={18} /></span>
      </button>
      <div className="qr-continue-foot">
        <div className="qr-continue-labels ui-tabular">
          <span className="qr-continue-pct"><strong>{Math.round(pct * 100)}%</strong> of {meta.nm} read</span>
          <span className="qr-continue-khatm">
            Khatm <strong>{khatm.completedSurahs}</strong> / {khatm.totalSurahs} surahs
          </span>
        </div>
        <Progress value={pct} label={`Progress in ${meta.nm}`} className="qr-continue-bar" />
      </div>
    </Hero>
  );
}
