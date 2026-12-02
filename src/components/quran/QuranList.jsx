import React, { useCallback, useMemo } from 'react';
import { Page, PageHeader, SearchField, Segmented, Chip, EmptyState, Button } from '../ui';
import { IconSearch } from '../Icons';
import ContinueReadingCard from './ContinueReadingCard';
import SurahGrid from './SurahGrid';
import JuzGrid, { filterJuz } from './JuzGrid';
import FullTextSearch from './FullTextSearch';
import CollectionsView from './CollectionsView';
import { SURAHS_META, filterSurahs, searchQuran } from './searchIndex';

const TABS = [
  { value: 'surahs', label: 'Surahs' },
  { value: 'juz', label: 'Juz' },
  { value: 'favorites', label: 'Saved' },
];

/** Surah list screen: one search field, Surahs/Juz/Saved, continue-reading hero. */
export default function QuranList({
  list,
  listActions,
  lastRead,
  saved,
  onOpenSurah,
  onOpenAyah,
  onOpenJuz,
  onPlaySurah,
  onPlayAyah,
}) {
  const { query, textMode, ftQuery, ftVisibleCount, listMode, activeCollectionId } = list;

  const ftResults = useMemo(() => searchQuran(ftQuery), [ftQuery]);
  const surahs = useMemo(() => (textMode ? SURAHS_META : filterSurahs(query)), [query, textMode]);
  const juzList = useMemo(() => filterJuz(textMode ? '' : query), [query, textMode]);
  const isTextSearching = textMode && ftQuery.length >= 3;

  const loadMore = useCallback(() => {
    listActions.update((prev) => ({ ...prev, ftVisibleCount: Math.min(prev.ftVisibleCount + 20, 50) }));
  }, [listActions]);

  const placeholder = textMode
    ? 'Search the meaning, e.g. patience'
    : listMode === 'juz' ? 'Filter juz by number or name' : 'Search surah name or number';

  return (
    <Page className="qr-page qr-list">
      <PageHeader
        eyebrow="Read"
        title={<span className="page-title">Al-Quran</span>}
        titleAr="القرآن الكريم"
        subtitle="114 surahs with English and Urdu translation, tafseer and recitation."
      />

      {!isTextSearching && !activeCollectionId && (
        <ContinueReadingCard lastRead={lastRead} onContinue={onOpenAyah} />
      )}

      <div className="qr-controls">
        <div className="qr-search">
          <SearchField
            value={query}
            onChange={(val) => listActions.search(val)}
            placeholder={placeholder}
            label={textMode ? 'Search in Quran text' : 'Search surahs'}
          />
          <Chip
            active={textMode}
            onClick={() => listActions.toggleTextMode()}
            className="qr-textmode"
            title="Search inside the translation text"
          >
            <IconSearch size={14} /> In text
          </Chip>
        </div>
        {!isTextSearching && (
          <Segmented
            options={TABS}
            value={listMode}
            onChange={(v) => listActions.update((prev) => ({ ...prev, listMode: v, activeCollectionId: null }))}
            label="Browse by"
            className="qr-tabs"
          />
        )}
      </div>

      {textMode && ftQuery.length < 3 && query.trim().length > 0 && (
        <div className="qr-hint">Type at least 3 letters to search the translation.</div>
      )}

      {isTextSearching ? (
        <FullTextSearch
          query={ftQuery}
          results={ftResults}
          visibleCount={ftVisibleCount}
          onLoadMore={loadMore}
          onOpen={(r) => { listActions.clearSearch(); onOpenAyah(r.surah, r.ayah); }}
          onPlay={onPlayAyah}
        />
      ) : listMode === 'juz' ? (
        juzList.length ? <JuzGrid juzList={juzList} onOpenJuz={onOpenJuz} /> : (
          <EmptyState title="No juz found" body={`Nothing matches “${query}”.`} />
        )
      ) : listMode === 'favorites' ? (
        <CollectionsView
          surahs={surahs}
          favoriteSurahs={saved.favoriteSurahs}
          bookmarks={saved.bookmarks}
          collections={saved.collections}
          activeCollectionId={activeCollectionId}
          setActiveCollectionId={(id) => listActions.update((prev) => ({ ...prev, activeCollectionId: id }))}
          onOpenSurah={onOpenSurah}
          onOpenAyah={onOpenAyah}
          onToggleSurahFavorite={saved.toggleSurahFavorite}
          onPlaySurah={onPlaySurah}
          onToggleBookmark={saved.toggleBookmark}
          onRemoveFromCollection={saved.removeAyahFromCollection}
          onCreateCollection={saved.createCollection}
          onDeleteCollection={saved.deleteCollection}
        />
      ) : surahs.length ? (
        <SurahGrid
          surahs={surahs}
          favoriteSurahs={saved.favoriteSurahs}
          currentSurah={lastRead?.surah}
          onOpen={onOpenSurah}
          onToggleFavorite={saved.toggleSurahFavorite}
          onPlay={onPlaySurah}
        />
      ) : (
        <EmptyState
          icon={<IconSearch size={22} />}
          title="No surah by that name"
          body={query.trim().length >= 3 ? 'Looking for a word inside the Quran instead?' : `Nothing matches “${query}”.`}
          action={query.trim().length >= 3 ? (
            <Button variant="primary" onClick={() => listActions.toggleTextMode(true)}>Search “{query.trim()}” in the text</Button>
          ) : null}
        />
      )}
    </Page>
  );
}
