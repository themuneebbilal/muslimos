import React, { useState } from 'react';
import { Button, EmptyState, IconButton, Section, cx } from '../ui';
import { IconBack, IconBookmark, IconPlus, IconTrash } from '../Icons';
import SurahGrid from './SurahGrid';
import { NewCollectionForm } from './CollectionSheet';
import { COLLECTION_TONES, CollectionIcon } from './useQuranCollections';
import { SURAH_BY_NUM, SURAH_TEXT } from './searchIndex';

function SavedAyah({ surah, ayah, onOpen, onRemove }) {
  const text = SURAH_TEXT[surah];
  const meta = SURAH_BY_NUM[surah];
  if (!text || !meta) return null;
  return (
    <div className="qr-saved-ayah">
      <button type="button" className="qr-saved-ayah-main" onClick={() => onOpen(surah, ayah)}>
        <span className="qr-result-ref">{meta.nm} <span className="ui-tabular">{surah}:{ayah}</span></span>
        <span className="qr-result-ar" lang="ar" dir="rtl">{text.a[ayah - 1] || ''}</span>
        <span className="qr-result-tr">{text.e[ayah - 1] || ''}</span>
      </button>
      {onRemove && (
        <IconButton label={`Remove ${surah}:${ayah}`} variant="ghost" size="sm" onClick={() => onRemove(surah, ayah)}>
          <IconTrash size={16} />
        </IconButton>
      )}
    </div>
  );
}

/** The "Saved" tab: favourite surahs, bookmarked ayahs and collections. */
export default function CollectionsView({
  surahs,
  favoriteSurahs,
  bookmarks,
  collections,
  activeCollectionId,
  setActiveCollectionId,
  onOpenSurah,
  onOpenAyah,
  onToggleSurahFavorite,
  onPlaySurah,
  onToggleBookmark,
  onRemoveFromCollection,
  onCreateCollection,
  onDeleteCollection,
}) {
  const [creating, setCreating] = useState(false);

  const activeCol = activeCollectionId ? collections.find((c) => c.id === activeCollectionId) : null;
  if (activeCol) {
    return (
      <div className="qr-col-detail">
        <div className="qr-col-detail-head">
          <IconButton label="Back to saved" variant="ghost" onClick={() => setActiveCollectionId(null)}>
            <IconBack size={18} />
          </IconButton>
          <span className={cx('ui-badge-icon', COLLECTION_TONES[activeCol.color] !== 'accent' && COLLECTION_TONES[activeCol.color])}>
            <CollectionIcon icon={activeCol.icon} size={18} />
          </span>
          <div className="qr-col-detail-title">
            <h2 className="ui-section-title">{activeCol.name}</h2>
            <div className="ui-section-sub ui-tabular">{activeCol.ayahs.length} ayah{activeCol.ayahs.length !== 1 ? 's' : ''}</div>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => { if (confirm(`Delete "${activeCol.name}"?`)) { onDeleteCollection(activeCol.id); setActiveCollectionId(null); } }}
          >
            <IconTrash size={14} /> Delete
          </Button>
        </div>
        {activeCol.ayahs.length === 0 ? (
          <EmptyState
            icon={<IconBookmark size={22} />}
            title="No ayahs yet"
            body="Open any surah, tap the more button on an ayah and choose Save to collection."
          />
        ) : (
          <div className="qr-saved-list">
            {activeCol.ayahs.map((a) => (
              <SavedAyah
                key={`${a.surah}:${a.ayah}`}
                surah={a.surah}
                ayah={a.ayah}
                onOpen={onOpenAyah}
                onRemove={(s, ay) => onRemoveFromCollection(activeCol.id, s, ay)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const favSurahs = surahs.filter((s) => favoriteSurahs.includes(s.n));
  const bookmarkList = bookmarks
    .map((id) => id.split(':').map(Number))
    .filter(([s, a]) => s && a);

  return (
    <div className="qr-saved">
      <Section title="Favourite surahs" subtitle="Tap the bookmark on any surah to keep it here.">
        {favSurahs.length ? (
          <SurahGrid
            surahs={favSurahs}
            favoriteSurahs={favoriteSurahs}
            onOpen={onOpenSurah}
            onToggleFavorite={onToggleSurahFavorite}
            onPlay={onPlaySurah}
          />
        ) : (
          <div className="qr-empty-line">No favourite surahs yet.</div>
        )}
      </Section>

      <Section title="Collections" subtitle="Group ayahs you want to return to.">
        <div className="qr-col-grid">
          {collections.map((c) => (
            <button key={c.id} type="button" className="qr-col" onClick={() => setActiveCollectionId(c.id)}>
              <span className={cx('ui-badge-icon', COLLECTION_TONES[c.color] !== 'accent' && COLLECTION_TONES[c.color])}>
                <CollectionIcon icon={c.icon} size={18} />
              </span>
              <span className="qr-col-name">{c.name}</span>
              <span className="qr-col-count ui-tabular">{c.ayahs.length} ayah{c.ayahs.length !== 1 ? 's' : ''}</span>
            </button>
          ))}
          {!creating && (
            <button type="button" className="qr-col qr-col-new" onClick={() => setCreating(true)}>
              <span className="ui-badge-icon neutral"><IconPlus size={18} /></span>
              <span className="qr-col-name">New collection</span>
            </button>
          )}
        </div>
        {creating && (
          <div className="ui-card qr-newcol-card">
            <NewCollectionForm
              onCreate={(data) => { onCreateCollection(data); setCreating(false); }}
              onCancel={() => setCreating(false)}
            />
          </div>
        )}
      </Section>

      <Section title="Bookmarked ayahs">
        {bookmarkList.length ? (
          <div className="qr-saved-list">
            {bookmarkList.map(([s, a]) => (
              <SavedAyah key={`${s}:${a}`} surah={s} ayah={a} onOpen={onOpenAyah} onRemove={(ss, aa) => onToggleBookmark(`${ss}:${aa}`)} />
            ))}
          </div>
        ) : (
          <div className="qr-empty-line">No bookmarks yet. Use the bookmark button on any ayah.</div>
        )}
      </Section>
    </div>
  );
}
