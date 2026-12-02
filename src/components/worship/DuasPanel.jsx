import React, { useEffect, useMemo, useRef } from 'react';
import { Card, IconBadge, IconButton, Button } from '../ui';
import {
  IconBack, IconBookmark, IconBookmarkFilled, IconCompass, IconHeart, IconHome,
  IconLearn, IconMoon, IconPrayer, IconShield, IconSunrise, IconStar,
} from '../Icons';
import { DUAS_DATA } from './worshipData';
import { Translation, QuranRefLink } from './AdhkarPanel';

const CATEGORY_META = {
  salah: { Icon: IconPrayer, tone: 'accent' },
  fasting: { Icon: IconMoon, tone: 'gold' },
  morning_evening: { Icon: IconSunrise, tone: 'accent' },
  protection: { Icon: IconShield, tone: 'accent' },
  daily: { Icon: IconHome, tone: 'gold' },
  forgiveness: { Icon: IconHeart, tone: 'gold' },
  distress: { Icon: IconHeart, tone: 'accent' },
  travel: { Icon: IconCompass, tone: 'gold' },
  food_drink: { Icon: IconHome, tone: 'gold' },
  sleep: { Icon: IconMoon, tone: 'accent' },
  masjid: { Icon: IconPrayer, tone: 'gold' },
  weather: { Icon: IconSunrise, tone: 'accent' },
  social: { Icon: IconHeart, tone: 'gold' },
  hajj_umrah: { Icon: IconLearn, tone: 'accent' },
  istikhara: { Icon: IconStar, tone: 'gold' },
  quranic_duas: { Icon: IconLearn, tone: 'gold' },
};

function DuaCard({ dua, lang, isFavorite, onToggleFavorite, onOpenQuranRef }) {
  return (
    <Card className="wr-dua" id={`wr-dua-${dua.id}`}>
      <div className="wr-dua-head">
        <div className="wr-dua-titles">
          <h3 className="wr-dua-title">{dua.title}</h3>
          {dua.context && <p className="wr-dua-context">{dua.context}</p>}
        </div>
        <IconButton
          variant="ghost"
          size="sm"
          label={isFavorite ? `Unpin ${dua.title}` : `Pin ${dua.title}`}
          active={isFavorite}
          onClick={() => onToggleFavorite(dua.id)}
        >
          {isFavorite ? <IconBookmarkFilled size={17} /> : <IconBookmark size={17} />}
        </IconButton>
      </div>
      <p className="ui-arabic wr-dua-ar" lang="ar">{dua.arabic}</p>
      {dua.transliteration && <p className="wr-translit">{dua.transliteration}</p>}
      <Translation en={dua.english} ur={dua.urdu} lang={lang} />
      <div className="wr-dua-foot">
        <QuranRefLink quranRef={dua.quranRef} label={dua.source} onOpenQuranRef={onOpenQuranRef} />
      </div>
    </Card>
  );
}

export default function DuasPanel({ lang, suggested, favorites, onToggleFavorite, categoryId, onCategoryChange, focusDuaId, onOpenQuranRef }) {
  const viewRef = useRef(null);
  const activeCategory = DUAS_DATA.find((c) => c.id === categoryId) || null;
  const pinned = useMemo(
    () => DUAS_DATA.flatMap((c) => c.duas.map((d) => ({ ...d, categoryId: c.id }))).filter((d) => favorites.includes(d.id)),
    [favorites],
  );

  useEffect(() => {
    if (!activeCategory) return;
    const target = (focusDuaId && document.getElementById(`wr-dua-${focusDuaId}`)) || viewRef.current;
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activeCategory, focusDuaId]);

  const cardProps = { lang, onToggleFavorite, onOpenQuranRef };

  if (activeCategory) {
    const meta = CATEGORY_META[activeCategory.id] || { Icon: IconLearn, tone: 'accent' };
    return (
      <section className="wr-block wr-scroll-anchor" ref={viewRef} aria-labelledby="wr-cat-title">
        <Button variant="ghost" size="sm" className="wr-back" onClick={() => onCategoryChange(null)}>
          <IconBack size={14} /> All categories
        </Button>
        <div className="wr-cat-head">
          <IconBadge tone={meta.tone}><meta.Icon size={18} /></IconBadge>
          <h2 className="ui-section-title" id="wr-cat-title">{activeCategory.title}</h2>
          <span className="wr-cat-ar" lang="ar">{activeCategory.titleAr}</span>
          <span className="wr-meta ui-tabular">{activeCategory.duas.length} {activeCategory.duas.length === 1 ? 'dua' : 'duas'}</span>
        </div>
        <div className="wr-dua-grid">
          {activeCategory.duas.map((dua) => (
            <DuaCard key={dua.id} dua={dua} isFavorite={favorites.includes(dua.id)} {...cardProps} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <>
      {pinned.length > 0 && (
        <section className="wr-block" aria-labelledby="wr-pinned-title">
          <div className="wr-head">
            <h2 className="ui-section-title" id="wr-pinned-title">Pinned duas</h2>
            <span className="wr-meta ui-tabular">{pinned.length}</span>
          </div>
          <div className="wr-pinned">
            {pinned.map((dua) => (
              <button key={dua.id} type="button" className="wr-pin" onClick={() => onCategoryChange(dua.categoryId, dua.id)}>
                <IconBookmarkFilled size={14} />
                <span>{dua.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="wr-block" aria-labelledby="wr-suggested-title">
        <div className="wr-head">
          <h2 className="ui-section-title" id="wr-suggested-title">Suggested now</h2>
        </div>
        <div className="wr-dua-grid">
          {suggested.map((dua) => (
            <DuaCard key={dua.id} dua={dua} isFavorite={favorites.includes(dua.id)} {...cardProps} />
          ))}
        </div>
      </section>

      <section className="wr-block" aria-labelledby="wr-cats-title">
        <div className="wr-head">
          <h2 className="ui-section-title" id="wr-cats-title">Dua categories</h2>
          <span className="wr-meta ui-tabular">{DUAS_DATA.length}</span>
        </div>
        <div className="wr-cat-grid">
          {DUAS_DATA.map((category) => {
            const meta = CATEGORY_META[category.id] || { Icon: IconLearn, tone: 'accent' };
            return (
              <Card key={category.id} className="wr-cat" onClick={() => onCategoryChange(category.id)}>
                <IconBadge tone={meta.tone} size="sm"><meta.Icon size={16} /></IconBadge>
                <span className="wr-cat-copy">
                  <span className="wr-cat-title">{category.title}</span>
                  <span className="wr-cat-count ui-tabular">{category.duas.length} {category.duas.length === 1 ? 'dua' : 'duas'}</span>
                </span>
              </Card>
            );
          })}
        </div>
      </section>
    </>
  );
}
