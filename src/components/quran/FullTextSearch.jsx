import React, { useEffect, useRef } from 'react';
import { IconPlay, IconSearch } from '../Icons';
import { EmptyState } from '../ui';

function highlightMatch(text, query) {
  if (!query || query.length < 3) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="qr-mark">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

/** Results of a full-text search. Infinite-scrolls 20 at a time. */
export default function FullTextSearch({ query, results, visibleCount, onLoadMore, onOpen, onPlay }) {
  const sentinelRef = useRef(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) onLoadMore();
    }, { rootMargin: '400px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [query, results.length, visibleCount, onLoadMore]);

  if (results.length === 0) {
    return (
      <EmptyState
        icon={<IconSearch size={22} />}
        title="No verses found"
        body={`Nothing in the English or Urdu translation matches “${query}”. Try a shorter or different word.`}
      />
    );
  }

  return (
    <div className="qr-results">
      <div className="qr-results-count ui-tabular">
        {results.length}{results.length >= 50 ? '+' : ''} result{results.length !== 1 ? 's' : ''} for “{query}”
      </div>
      {results.slice(0, visibleCount).map((r) => {
        const showUr = r.urRaw && r.ur.includes(query.toLowerCase()) && !r.en.includes(query.toLowerCase());
        return (
          <div key={`${r.surah}:${r.ayah}`} className="qr-result">
            <button type="button" className="qr-result-main" onClick={() => onOpen(r)}>
              <span className="qr-result-head">
                <span className="qr-result-ref">{r.name} <span className="ui-tabular">{r.surah}:{r.ayah}</span></span>
              </span>
              <span className="qr-result-ar" lang="ar" dir="rtl">{r.arRaw}</span>
              <span className={showUr ? 'qr-result-tr is-ur' : 'qr-result-tr'} dir={showUr ? 'rtl' : undefined}>
                {highlightMatch(showUr ? r.urRaw : r.enRaw, query)}
              </span>
            </button>
            <button type="button" className="qr-mini qr-result-play" onClick={() => onPlay(r)} aria-label={`Play ayah ${r.surah}:${r.ayah}`}>
              <IconPlay size={14} />
            </button>
          </div>
        );
      })}
      {visibleCount < results.length && (
        <div ref={sentinelRef} className="qr-more">Loading more results…</div>
      )}
    </div>
  );
}
