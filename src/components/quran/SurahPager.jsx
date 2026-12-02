import React from 'react';
import { IconBack, IconForward } from '../Icons';
import { SURAH_BY_NUM, SURAH_TEXT } from './searchIndex';

/** Previous / next surah at the end of the reading column. */
export default function SurahPager({ surah, onOpen }) {
  const prev = surah > 1 && SURAH_TEXT[surah - 1] ? SURAH_BY_NUM[surah - 1] : null;
  const next = surah < 114 && SURAH_TEXT[surah + 1] ? SURAH_BY_NUM[surah + 1] : null;
  if (!prev && !next) return null;
  return (
    <nav className="qr-pager" aria-label="Surah navigation">
      {prev ? (
        <button type="button" className="qr-pager-btn is-prev" onClick={() => onOpen(prev.n)}>
          <IconBack size={18} />
          <span className="qr-pager-copy">
            <span className="qr-pager-label">Previous surah</span>
            <span className="qr-pager-name">{prev.n}. {prev.nm}</span>
          </span>
          <span className="qr-pager-ar" lang="ar" dir="rtl">{prev.ar}</span>
        </button>
      ) : <span />}
      {next ? (
        <button type="button" className="qr-pager-btn is-next" onClick={() => onOpen(next.n)}>
          <span className="qr-pager-ar" lang="ar" dir="rtl">{next.ar}</span>
          <span className="qr-pager-copy">
            <span className="qr-pager-label">Next surah</span>
            <span className="qr-pager-name">{next.n}. {next.nm}</span>
          </span>
          <IconForward size={18} />
        </button>
      ) : <span />}
    </nav>
  );
}
