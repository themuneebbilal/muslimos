import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, SearchField, Sheet, cx } from '../ui';
import StarMedallion from './StarMedallion';
import { SURAH_TEXT, filterSurahs, surahMeaning } from './searchIndex';

/** Sheet to jump to an ayah in this surah or switch to another surah. */
export default function SurahNavigator({ open, onClose, meta, onJump, onOpenSurah }) {
  const [query, setQuery] = useState('');
  const [ayah, setAyah] = useState('');
  const listRef = useRef(null);
  const surahs = useMemo(() => filterSurahs(query).filter((s) => !!SURAH_TEXT[s.n]), [query]);

  useEffect(() => {
    if (!open) { setQuery(''); setAyah(''); return; }
    // Bring the current surah into view.
    const t = setTimeout(() => {
      listRef.current?.querySelector('.is-current')?.scrollIntoView({ block: 'center' });
    }, 30);
    return () => clearTimeout(t);
  }, [open]);

  function jump(e) {
    e?.preventDefault?.();
    const n = parseInt(ayah, 10);
    if (!n || n < 1 || n > meta.v) return;
    onJump(n);
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Go to" className="qr-nav-sheet">
      <form className="qr-jump" onSubmit={jump}>
        <label className="qr-field-label" htmlFor="qr-jump-input">Ayah in {meta.nm}</label>
        <div className="qr-jump-row">
          <input
            id="qr-jump-input"
            className="ui-input ui-tabular"
            type="number"
            inputMode="numeric"
            min={1}
            max={meta.v}
            placeholder={`1 – ${meta.v}`}
            value={ayah}
            onChange={(e) => setAyah(e.target.value)}
          />
          <Button variant="primary" onClick={jump} disabled={!ayah}>Go</Button>
        </div>
      </form>

      <div className="qr-field-label">Surah</div>
      <SearchField value={query} onChange={setQuery} placeholder="Search surah name or number" />
      <div className="qr-nav-list" ref={listRef}>
        {surahs.map((s) => (
          <button
            key={s.n}
            type="button"
            className={cx('qr-nav-row', s.n === meta.n && 'is-current')}
            aria-current={s.n === meta.n ? 'true' : undefined}
            onClick={() => { onOpenSurah(s.n); onClose(); }}
          >
            <StarMedallion>{s.n}</StarMedallion>
            <span className="qr-nav-row-body">
              <span className="qr-nav-row-name">{s.nm}</span>
              <span className="qr-nav-row-sub ui-tabular">{surahMeaning(s) ? `${s.mn} · ` : ''}{s.v} ayahs</span>
            </span>
            <span className="qr-nav-row-ar" lang="ar" dir="rtl">{s.ar}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
