import React, { useEffect, useMemo, useState } from 'react';
import { HADITH_COLLECTIONS } from '../data/hadithCollections';
import NAWAWI_DATA from '../data/hadith-nawawi.json';
import { IconBookmarkFilled, IconCollection, IconForward, IconHadith, IconStar } from './Icons';
import { getCollectionDownloadState, queueCollectionDownload, subscribeHadithDownloads } from '../utils/hadithApi';
import { safeGetJSON, safeSetJSON } from '../utils/safeStorage';
import { Page, PageHeader, Hero, Card, IconBadge, Pill, Section, SearchField, EmptyState } from './ui';
import ShareMenu from './hadith/ShareMenu';
import HadithItem from './hadith/HadithItem';
import DownloadButton from './hadith/DownloadButton';
import { KUTUB_SITTAH, TIERS, formatBytes, getCardState, readLang, readLastCollection } from './hadith/hadithState';
import '../styles/pages/hadith.css';

const LONG_HADITH = 420;

function statusText(state, isOffline) {
  switch (state.status) {
    case 'bundled': return 'Built in';
    case 'downloaded': return 'Offline';
    case 'downloading': return `Downloading ${state.pct}%`;
    case 'queued':
    case 'queued_resume': return 'Queued';
    case 'error': return 'Download failed';
    case 'included': return `${(state.includedCount || state.cached).toLocaleString()} included`;
    case 'partial': return `${state.cached.toLocaleString()} cached`;
    default: return isOffline ? 'Download required' : '';
  }
}

function CollectionCard({ collection: c, state, isOffline, onOpen }) {
  const tier = TIERS[c.tier] || TIERS.secondary;
  const canOpen = !isOffline || c.bundled || state.status === 'included' || state.status === 'downloaded';

  function handleDownload() {
    const meta = getCollectionDownloadState(c.id);
    const total = c.totalHadith.toLocaleString();
    const approx = formatBytes(Math.max(meta.bytes || 0, c.totalHadith * 1500));
    const prompt = meta.status === 'error' || meta.status === 'queued_resume'
      ? `Resume download for ${c.nameEn}? (${total} hadith · ${approx})`
      : `Download ${c.nameEn}? (${total} hadith · ${approx})`;
    if (!window.confirm(prompt)) return;
    queueCollectionDownload(c.apiName, c.id, c.totalHadith);
  }

  const st = statusText(state, isOffline);
  return (
    <div className={`hd-coll${canOpen ? '' : ' is-locked'}`}>
      <button
        type="button"
        className="hd-coll-main"
        onClick={() => onOpen(c.id)}
        disabled={!canOpen}
        aria-label={`${c.nameEn}, ${c.totalHadith.toLocaleString()} hadith, ${tier.label}${st ? `, ${st}` : ''}`}
      >
        <span className="hd-coll-en">{c.nameEn}</span>
        <span className="hd-coll-ar" lang="ar" dir="rtl">{c.nameAr}</span>
        <span className="hd-coll-meta">
          <span className="ui-tabular">{c.totalHadith.toLocaleString()} hadith</span>
          <Pill tone={tier.tone}>{tier.label}</Pill>
          {st && <span className={`hd-coll-status s-${state.status}`}>{st}</span>}
        </span>
      </button>
      {!c.bundled && (
        <div className="hd-coll-dl">
          <DownloadButton name={c.nameEn} status={state.status} pct={state.pct} onDownload={handleDownload} />
        </div>
      )}
    </div>
  );
}

export default function HadithPage({ onOpenCollection }) {
  const [search, setSearch] = useState('');
  const [downloadTick, setDownloadTick] = useState(0);
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [bookmarks, setBookmarks] = useState(() => safeGetJSON('mos_bookmarks', []));
  const [expanded, setExpanded] = useState(false);
  const [lang] = useState(readLang);
  const last = useMemo(() => readLastCollection(), []);
  const open = (id) => onOpenCollection && onOpenCollection(id);

  // Daily hadith from Nawawi (always available offline)
  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
  const dailyHadith = NAWAWI_DATA[dayOfYear % NAWAWI_DATA.length];
  const dailyIsLong = dailyHadith && (dailyHadith.english.length > LONG_HADITH || dailyHadith.arabic.length > LONG_HADITH);

  // Search over bundled Nawawi
  const searchResults = useMemo(() => {
    if (!search) return [];
    const q = search.toLowerCase();
    return NAWAWI_DATA.filter((h) =>
      h.english.toLowerCase().includes(q) ||
      h.arabic.includes(search) ||
      h.reference.toLowerCase().includes(q));
  }, [search]);

  const states = useMemo(() => {
    const out = {};
    HADITH_COLLECTIONS.forEach((c) => { out[c.id] = getCardState(c); });
    return out;
  }, [downloadTick]);

  useEffect(() => subscribeHadithDownloads(() => setDownloadTick((t) => t + 1)), []);

  useEffect(() => {
    const handle = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', handle);
    window.addEventListener('offline', handle);
    return () => {
      window.removeEventListener('online', handle);
      window.removeEventListener('offline', handle);
    };
  }, []);

  function toggleBookmark(id) {
    const updated = bookmarks.includes(id) ? bookmarks.filter((b) => b !== id) : [...bookmarks, id];
    setBookmarks(updated);
    safeSetJSON('mos_bookmarks', updated);
  }

  const lastCollection = last && HADITH_COLLECTIONS.find((c) => c.id === last.id);
  const continueTarget = lastCollection || HADITH_COLLECTIONS.find((c) => c.id === 'nawawi40');
  const kutub = KUTUB_SITTAH.map((id) => HADITH_COLLECTIONS.find((c) => c.id === id)).filter(Boolean);
  const others = HADITH_COLLECTIONS.filter((c) => !KUTUB_SITTAH.includes(c.id));
  const latestSaved = [...bookmarks].reverse().map((id) => NAWAWI_DATA.find((h) => h.id === id)).find(Boolean) || null;
  const totalHadith = HADITH_COLLECTIONS.reduce((n, c) => n + (c.totalHadith || 0), 0);
  const offlineCount = HADITH_COLLECTIONS.filter((c) => states[c.id]?.status === 'downloaded' || c.bundled).length;

  return (
    <Page className="hd-page">
      <PageHeader
        eyebrow="Read"
        title="Hadith"
        titleAr="الحديث"
        subtitle="The sayings and practice of the Prophet ﷺ, from the major collections."
        actions={isOffline ? <Pill tone="gold">Offline</Pill> : null}
      />

      {!search && (
          <div className="hd-top">
            {dailyHadith && (
              <Hero className="hd-daily">
                <div className="hd-daily-head">
                  <span className="hd-daily-eyebrow"><IconStar size={13} /> Hadith of the day</span>
                  <ShareMenu hadith={dailyHadith} lang="en" label="Share hadith of the day" onHero />
                </div>
                <div className={`hd-daily-body${dailyIsLong && !expanded ? ' is-clamped' : ''}`} id="hd-daily-body">
                  <p className="hd-daily-ar" lang="ar" dir="rtl">{dailyHadith.arabic}</p>
                  <p className="hd-daily-en">{dailyHadith.english}</p>
                </div>
                <div className="hd-daily-foot">
                  <span className="hd-daily-ref">{dailyHadith.reference}</span>
                  {dailyIsLong && (
                    <button
                      type="button"
                      className="hd-daily-more"
                      aria-expanded={expanded}
                      aria-controls="hd-daily-body"
                      onClick={() => setExpanded((v) => !v)}
                    >
                      {expanded ? 'Show less' : 'Read in full'}
                    </button>
                  )}
                </div>
              </Hero>
            )}

            <div className="hd-side">
              <Card onClick={() => open('_saved')} className="hd-quick">
                <span className="hd-quick-row">
                  <IconBadge tone="gold"><IconBookmarkFilled size={18} /></IconBadge>
                  <span className="hd-quick-body">
                    <span className="hd-quick-eyebrow">Saved</span>
                    <span className="hd-quick-title">Your saved hadith</span>
                  </span>
                  {bookmarks.length > 0 && <span className="hd-quick-count ui-tabular">{bookmarks.length}</span>}
                  <IconForward size={18} className="hd-quick-chev" />
                </span>
                {latestSaved ? (
                  <span className="hd-quick-snippet">
                    <span className="hd-quick-snippet-text">{latestSaved.english}</span>
                    <span className="hd-quick-snippet-ref">{latestSaved.reference}</span>
                  </span>
                ) : (
                  <span className="hd-quick-sub">
                    {bookmarks.length === 0 ? 'Tap the bookmark on any hadith to keep it here.' : `${bookmarks.length} saved across your collections`}
                  </span>
                )}
              </Card>

              {continueTarget && (
                <Card onClick={() => open(continueTarget.id)} className="hd-quick">
                  <span className="hd-quick-row">
                    <IconBadge>{continueTarget.id === 'nawawi40' ? <IconStar size={18} /> : <IconCollection size={18} />}</IconBadge>
                    <span className="hd-quick-body">
                      <span className="hd-quick-eyebrow">{lastCollection ? 'Continue reading' : 'Start here'}</span>
                      <span className="hd-quick-title">{continueTarget.nameEn}</span>
                    </span>
                    <IconForward size={18} className="hd-quick-chev" />
                  </span>
                  <span className="hd-quick-sub">
                    <span className="ui-tabular">{continueTarget.totalHadith.toLocaleString()} hadith</span>
                    <span className="hd-quick-ar" lang="ar" dir="rtl">{continueTarget.nameAr}</span>
                  </span>
                </Card>
              )}

              <Card className="hd-library">
                <span className="hd-quick-eyebrow">Your library</span>
                <span className="hd-library-stats">
                  <span className="hd-library-stat"><strong className="ui-tabular">{HADITH_COLLECTIONS.length}</strong> collections</span>
                  <span className="hd-library-stat"><strong className="ui-tabular">{offlineCount}</strong> offline</span>
                  <span className="hd-library-stat"><strong className="ui-tabular">{totalHadith.toLocaleString()}</strong> hadith</span>
                  <span className="hd-library-stat"><strong className="ui-tabular">{bookmarks.length}</strong> saved</span>
                </span>
              </Card>
            </div>
          </div>
      )}

      <div className="hd-search-row">
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search the 40 Hadith Nawawi"
          label="Search hadith"
        />
      </div>

      {search ? (
        <Section
          title="Search results"
          subtitle={`${searchResults.length} result${searchResults.length !== 1 ? 's' : ''} in 40 Hadith Nawawi`}
        >
          {searchResults.length === 0 ? (
            <EmptyState icon={<IconHadith size={22} />} title="No matches" body="Try a different word, or open a collection to search inside it." />
          ) : (
            <div className="hd-list hd-list-search">
              {searchResults.slice(0, 20).map((h) => (
                <HadithItem
                  key={h.id}
                  hadith={h}
                  lang={lang}
                  bookmarked={bookmarks.includes(h.id)}
                  onToggleBookmark={toggleBookmark}
                />
              ))}
            </div>
          )}
        </Section>
      ) : (
        <>
          <Section
            title="Kutub al-Sittah"
            subtitle="The six canonical collections"
            className="hd-group"
          >
            <div className="hd-grid">
              {kutub.map((c) => (
                <CollectionCard key={c.id} collection={c} state={states[c.id]} isOffline={isOffline} onOpen={open} />
              ))}
            </div>
          </Section>

          <Section
            title="Other collections"
            subtitle={`Forty Hadith, Riyad as-Salihin, the Muwatta and the Musnad · ${offlineCount} of ${HADITH_COLLECTIONS.length} available offline`}
            className="hd-group"
          >
            <div className="hd-grid">
              {others.map((c) => (
                <CollectionCard key={c.id} collection={c} state={states[c.id]} isOffline={isOffline} onOpen={open} />
              ))}
            </div>
          </Section>
        </>
      )}
    </Page>
  );
}
