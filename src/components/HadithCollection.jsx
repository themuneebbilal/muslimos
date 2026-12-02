import React, { useState, useMemo, useEffect, useRef } from 'react';
import { HADITH_COLLECTIONS } from '../data/hadithCollections';
import NAWAWI_DATA from '../data/hadith-nawawi.json';
import { fetchHadith, fetchChapters, mapApiHadith, getCachedCount, downloadCollection, hasIncludedHadith, isFullyDownloaded, loadAllCached, getCollectionDownloadState, subscribeHadithDownloads, removeOfflineCollection } from '../utils/hadithApi';
import { IconBookmark, IconCheck, IconDownload, IconHadith, IconTrash } from './Icons';
import { safeGetJSON, safeSetJSON } from '../utils/safeStorage';
import { Page, PageHeader, Card, Segmented, SearchField, Chip, Button, Progress, EmptyState } from './ui';
import HadithItem from './hadith/HadithItem';
import { readLang, writeLang, writeLastCollection } from './hadith/hadithState';
import '../styles/pages/hadith.css';

const LANG_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'ur', label: 'اردو' },
];

function SkeletonItem() {
  return (
    <div className="hd-item hd-item-skeleton" aria-hidden="true">
      <div className="ui-skeleton" style={{ width: 34, height: 34, borderRadius: 999 }} />
      <div className="ui-skeleton" style={{ height: 22, marginTop: 18 }} />
      <div className="ui-skeleton" style={{ height: 22, marginTop: 10, width: '82%', marginLeft: 'auto' }} />
      <div className="ui-skeleton" style={{ height: 14, marginTop: 18, width: '90%' }} />
      <div className="ui-skeleton" style={{ height: 14, marginTop: 8, width: '60%' }} />
    </div>
  );
}

export default function HadithCollection({ collectionId, onBack }) {
  const [lang, setLang] = useState(readLang);
  const [search, setSearch] = useState('');
  const [bookmarks, setBookmarks] = useState(() => safeGetJSON('mos_bookmarks', []));

  // API-driven state
  const [hadithList, setHadithList] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [chapterFilter, setChapterFilter] = useState('All');

  // Download state
  const [downloading, setDownloading] = useState(false);
  const [dlProgress, setDlProgress] = useState({ done: 0, total: 0 });
  const [downloadTick, setDownloadTick] = useState(0);
  const [usingIncludedFallback, setUsingIncludedFallback] = useState(false);

  const sentinelRef = useRef(null);
  const loadedRef = useRef(false);

  const isSaved = collectionId === '_saved';
  const collection = HADITH_COLLECTIONS.find(c => c.id === collectionId);
  const isBundled = collection?.bundled;
  const isIncluded = collection ? hasIncludedHadith(collection.apiName || collection.id) : false;
  const collectionDownloaded = collection ? (isBundled || isFullyDownloaded(collection.id)) : false;
  const isNawawi = collectionId === 'nawawi40';

  // Get all bookmarked hadith for saved view
  const [savedHadith, setSavedHadith] = useState([]);

  useEffect(() => subscribeHadithDownloads(() => setDownloadTick((tick) => tick + 1)), []);

  // Remember the last opened collection for "Continue reading" on the library.
  useEffect(() => {
    if (collection && !isSaved) writeLastCollection(collection.id);
  }, [collectionId]);

  // Stay in sync when the language changes elsewhere (Settings).
  useEffect(() => {
    const onLang = (e) => setLang(e.detail === 'ur' ? 'ur' : 'en');
    window.addEventListener('mos:lang', onLang);
    return () => window.removeEventListener('mos:lang', onLang);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      if (isSaved) {
        const all = [];
        NAWAWI_DATA.forEach(h => {
          if (bookmarks.includes(h.id)) all.push(h);
        });
        for (const c of HADITH_COLLECTIONS) {
          if (c.bundled) continue;
          const cached = await loadAllCached(c.id);
          cached.forEach((apiH) => {
            const mapped = mapApiHadith(apiH, c.id, c.nameEn);
            if (bookmarks.includes(mapped.id)) all.push(mapped);
          });
        }
        if (!cancelled) setSavedHadith(all);
        return;
      }

      if (isNawawi) {
        setHadithList(NAWAWI_DATA);
        setHasMore(false);
        setUsingIncludedFallback(false);
        return;
      }

      if (collection && collectionDownloaded) {
        const all = await loadAllCached(collection.id);
        const mapped = all.map(h => mapApiHadith(h, collection.id, collection.nameEn));
        if (!cancelled) {
          setHadithList(mapped);
          setHasMore(false);
          setUsingIncludedFallback(false);
        }
        return;
      }

      if (collection?.apiName) {
        setUsingIncludedFallback(false);
        await loadPage(1);
        fetchChapters(collection.apiName).then((chs) => {
          if (!cancelled && chs.length > 0) setChapters(chs);
        });
      }
    }

    loadInitial();
    return () => { cancelled = true; };
  }, [collectionId, isIncluded, isSaved, isNawawi, bookmarks, downloadTick]);

  async function loadPage(p) {
    if (loading || !collection?.apiName) return;
    setLoading(true);
    setError(null);
    try {
      const { data, hasMore: more, error: err, source, fallbackError } = await fetchHadith(collection.apiName, p, 20);
      if (err) { setError(err); setLoading(false); return; }
      const mapped = data.map(h => mapApiHadith(h, collection.id, collection.nameEn));
      setHadithList(prev => {
        const ids = new Set(prev.map(h => h.id));
        return [...prev, ...mapped.filter(h => !ids.has(h.id))];
      });
      setHasMore(more);
      setPage(p);
      setUsingIncludedFallback(source === 'included');
      if (fallbackError && p === 1) {
        setNotice('Showing the starter hadith included in the app because the full collection could not be reached.');
      }
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }

  // Infinite scroll observer
  useEffect(() => {
    if (!hasMore || loading || isSaved || isNawawi || usingIncludedFallback || collectionDownloaded) return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && hasMore && !loading) {
        loadPage(page + 1);
      }
    }, { rootMargin: '400px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, loading, page, usingIncludedFallback, collectionDownloaded, isSaved, isNawawi]);

  const source = isSaved ? savedHadith : hadithList;

  // Filter
  const displayList = useMemo(() => {
    let list = source;
    if (chapterFilter !== 'All') {
      list = list.filter(h => h.chapter === chapterFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(h =>
        (h.english || '').toLowerCase().includes(q) ||
        (h.arabic || '').includes(search) ||
        (h.reference || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [source, chapterFilter, search]);

  // Chapter list from data, with counts
  const chapterOptions = useMemo(() => {
    const counts = new Map();
    source.forEach(h => { if (h.chapter) counts.set(h.chapter, (counts.get(h.chapter) || 0) + 1); });
    return [{ name: 'All', count: source.length }, ...Array.from(counts, ([name, count]) => ({ name, count }))];
  }, [source]);
  const showChapters = chapterOptions.length > 2;

  function toggleBookmark(id) {
    const updated = bookmarks.includes(id) ? bookmarks.filter(b => b !== id) : [...bookmarks, id];
    setBookmarks(updated);
    safeSetJSON('mos_bookmarks', updated);
  }

  function changeLang(next) {
    setLang(next);
    writeLang(next);
  }

  async function handleDownload() {
    if (!collection?.apiName || downloading) return;
    setDownloading(true);
    setDlProgress({ done: 0, total: collection.totalHadith });
    try {
      await downloadCollection(collection.apiName, collection.id, collection.totalHadith, (done, total) => {
        setDlProgress({ done, total });
      });
      // Reload all data
      const all = await loadAllCached(collection.id);
      const mapped = all.map(h => mapApiHadith(h, collection.id, collection.nameEn));
      setHadithList(mapped);
      setHasMore(false);
      setNotice(null);
    } catch (e) {
      setError('Download failed: ' + e.message);
    }
    setDownloading(false);
  }

  async function handleRemoveOffline() {
    if (!collection || isIncluded || isBundled) return;
    if (!window.confirm(`Remove offline data for ${collection.nameEn}?`)) return;
    await removeOfflineCollection(collection.id);
    setHadithList([]);
    setHasMore(true);
    loadedRef.current = false;
    setDownloadTick((tick) => tick + 1);
  }

  const currentDownloadState = collection ? getCollectionDownloadState(collection.id) : null;
  const includedCount = collection && isIncluded ? getCachedCount(collection.apiName || collection.id) : 0;
  const offlineCount = collection ? getCachedCount(collection.id) : 0;
  const cachedCount = collection ? Math.max(includedCount, offlineCount) : (isNawawi ? 42 : 0);
  const fullyDownloaded = collectionDownloaded;
  const isQueued = currentDownloadState?.status === 'queued' || currentDownloadState?.status === 'queued_resume';
  const isPartial = currentDownloadState?.status === 'partial' || (!fullyDownloaded && cachedCount > 0);
  const dlPct = dlProgress.total > 0 ? Math.min(1, dlProgress.done / dlProgress.total) : 0;

  const downloadLabel = downloading
    ? `Downloading ${dlProgress.done.toLocaleString()} / ${dlProgress.total.toLocaleString()}`
    : isQueued
      ? 'Queued for download'
      : currentDownloadState?.status === 'error'
        ? 'Resume download'
        : isIncluded
          ? 'Download full collection'
          : isPartial
            ? 'Continue download'
            : 'Download for offline';

  let offlineLine = null;
  if (collection && cachedCount > 0) {
    offlineLine = usingIncludedFallback
      ? `Showing ${includedCount} included hadith while offline`
      : isBundled || fullyDownloaded
        ? 'Available offline'
        : isIncluded
          ? `${includedCount} starter hadith included in the app`
          : `${cachedCount.toLocaleString()} cached on this device`;
  }

  const title = isSaved ? 'Saved hadith' : (collection?.nameEn || 'Hadith');
  const subtitle = isSaved
    ? `${bookmarks.length} saved across your collections`
    : collection?.compiler;

  const chapterNav = showChapters && (
    <nav className="hd-chapters" aria-label="Chapters">
      <div className="hd-rail-label">Chapters</div>
      <div className="hd-chapters-list">
        {chapterOptions.map(c => (
          <button
            key={c.name}
            type="button"
            className={`hd-chapter${chapterFilter === c.name ? ' active' : ''}`}
            aria-current={chapterFilter === c.name ? 'true' : undefined}
            onClick={() => setChapterFilter(c.name)}
          >
            <span className="hd-chapter-name">{c.name === 'All' ? 'All chapters' : c.name}</span>
            <span className="hd-chapter-count ui-tabular">{c.count}</span>
          </button>
        ))}
      </div>
    </nav>
  );

  return (
    <Page className="hd-page hd-reader">
      <PageHeader
        eyebrow={isSaved ? 'Hadith' : 'Hadith collection'}
        title={title}
        titleAr={isSaved ? undefined : collection?.nameAr}
        subtitle={subtitle}
        onBack={onBack}
      />

      <div className="ui-split hd-split">
        <aside className="ui-split-side hd-rail" aria-label="Collection tools">
          {collection && !isSaved && (
            <Card className="hd-meta">
              <dl className="hd-meta-stats">
                <div>
                  <dt>Hadith</dt>
                  <dd className="ui-tabular">{collection.totalHadith.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Compiler died</dt>
                  <dd className="ui-tabular">{collection.compilerDeath}</dd>
                </div>
              </dl>
              {collection.description && <p className="hd-meta-desc">{collection.description}</p>}
              {offlineLine && (
                <p className="hd-meta-offline"><IconCheck size={14} /> {offlineLine}</p>
              )}
              {!isBundled && !fullyDownloaded && (
                <div className="hd-meta-dl">
                  <Button
                    variant={currentDownloadState?.status === 'error' ? 'gold' : 'secondary'}
                    size="sm"
                    block
                    onClick={handleDownload}
                    disabled={downloading || isQueued}
                  >
                    <IconDownload size={15} />
                    {downloadLabel}
                  </Button>
                  {downloading && <Progress value={dlPct} label="Download progress" />}
                </div>
              )}
              {!isBundled && fullyDownloaded && !isIncluded && (
                <Button variant="danger" size="sm" block onClick={handleRemoveOffline}>
                  <IconTrash size={15} />
                  Remove offline data
                </Button>
              )}
            </Card>
          )}

          <Card className="hd-tools">
            <div className="hd-tools-row">
              <div className="hd-rail-label" id="hd-lang-label">Translation</div>
              <Segmented
                options={LANG_OPTIONS}
                value={lang}
                onChange={changeLang}
                label="Translation language"
                size="sm"
              />
            </div>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder={isSaved ? 'Search saved hadith' : 'Search this collection'}
            />
            <div className="hd-chapters-desktop">{chapterNav}</div>
          </Card>
        </aside>

        <div className="hd-main">
          {showChapters && (
            <div className="ui-chips scroll hd-chips" role="group" aria-label="Chapters">
              {chapterOptions.map(c => (
                <Chip key={c.name} size="sm" active={chapterFilter === c.name} onClick={() => setChapterFilter(c.name)}>
                  {c.name === 'All' ? 'All chapters' : c.name}
                </Chip>
              ))}
            </div>
          )}

          {notice && <div className="hd-notice" role="status">{notice}</div>}
          {error && <div className="hd-notice is-error" role="alert">{error}</div>}

          {(search || chapterFilter !== 'All') && displayList.length > 0 && (
            <p className="hd-count ui-tabular">
              {displayList.length} hadith{chapterFilter !== 'All' ? ` in ${chapterFilter}` : ''}{search ? ` matching “${search}”` : ''}
            </p>
          )}

          <div className="hd-list">
            {displayList.map(h => (
              <HadithItem
                key={h.id}
                hadith={h}
                lang={lang}
                bookmarked={bookmarks.includes(h.id)}
                onToggleBookmark={toggleBookmark}
                showChapter={chapterFilter === 'All'}
              />
            ))}

            {loading && (
              <>
                <SkeletonItem />
                <SkeletonItem />
                <SkeletonItem />
              </>
            )}
          </div>

          {/* Infinite scroll sentinel */}
          {hasMore && !loading && !isSaved && !isNawawi && (
            <div ref={sentinelRef} className="hd-sentinel" />
          )}

          {!loading && displayList.length === 0 && (
            isSaved && !search ? (
              <EmptyState
                icon={<IconBookmark size={22} />}
                title="No saved hadith yet"
                body="Tap the bookmark on any hadith to keep it here."
              />
            ) : (
              <EmptyState
                icon={<IconHadith size={22} />}
                title={search ? 'No matches' : error ? 'Could not load hadith' : 'Loading…'}
                body={search
                  ? 'No hadith found matching your search.'
                  : error
                    ? 'Please check your connection, or download this collection for offline reading.'
                    : undefined}
              />
            )
          )}
        </div>
      </div>
    </Page>
  );
}
