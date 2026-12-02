import React from 'react';
import { Card, Segmented, Progress } from '../ui';
import { IconCheck } from '../Icons';
import { ADHKAR_SECTIONS } from './worshipData';

const SECTION_OPTIONS = Object.values(ADHKAR_SECTIONS).map((s) => ({ value: s.id, label: s.label }));
export const LANG_OPTIONS = [
  { value: 'en', label: 'EN' },
  { value: 'ur', label: 'اردو' },
];

/** Translation line that falls back to English when Urdu is missing. */
export function Translation({ en, ur, lang, className = '' }) {
  if (lang === 'ur' && ur) {
    return <p className={`wr-trans ui-urdu ${className}`} lang="ur" dir="rtl">{ur}</p>;
  }
  return <p className={`wr-trans ${className}`}>{en}</p>;
}

export function QuranRefLink({ quranRef, label, onOpenQuranRef }) {
  if (quranRef && onOpenQuranRef) {
    return (
      <button type="button" className="wr-ref is-link" onClick={() => onOpenQuranRef(quranRef.surah, quranRef.ayah)}>
        {label || quranRef.label} <span aria-hidden="true">›</span>
      </button>
    );
  }
  return label ? <span className="wr-ref">{label}</span> : null;
}

function AdhkarCard({ item, count, lang, onCount, onOpenQuranRef }) {
  const target = item.c;
  const done = count >= target;
  const pct = Math.min(100, (count / target) * 100);

  return (
    <Card className={`wr-dhikr${done ? ' is-done' : ''}`}>
      <p className="ui-arabic wr-dhikr-ar" lang="ar">{item.a}</p>
      <Translation en={item.en} ur={item.ur} lang={lang} />
      <div className="wr-dhikr-foot">
        <QuranRefLink quranRef={item.quranRef} label={item.source} onOpenQuranRef={onOpenQuranRef} />
        <button
          type="button"
          className={`wr-counter${done ? ' is-done' : ''}`}
          style={{ '--wr-pct': `${pct}%` }}
          onClick={onCount}
          disabled={done}
          aria-label={done ? `Completed, ${target} of ${target}` : `Count. ${count} of ${target}`}
        >
          <span className="wr-counter-fill" aria-hidden="true" />
          <span className="wr-counter-text ui-tabular">
            {done ? <><IconCheck size={14} /> Done {target}/{target}</> : <>Tap to count <strong>{count}/{target}</strong></>}
          </span>
        </button>
      </div>
    </Card>
  );
}

export default function AdhkarPanel({ sectionId, onSectionChange, lang, onLangChange, counts, onCount, onResetSection, onOpenQuranRef }) {
  const section = ADHKAR_SECTIONS[sectionId] || ADHKAR_SECTIONS.morning;
  const done = section.items.filter((item) => (counts[item.id] || 0) >= item.c).length;
  const anyProgress = section.items.some((item) => counts[item.id]);

  return (
    <section className="wr-block" aria-labelledby="wr-adhkar-title">
      <div className="wr-head">
        <h2 className="ui-section-title" id="wr-adhkar-title">{section.title}</h2>
        <span className="wr-meta ui-tabular">{done} of {section.items.length} done</span>
        {anyProgress && (
          <button type="button" className="ui-section-action wr-head-action" onClick={onResetSection}>Reset</button>
        )}
      </div>
      <div className="wr-toolbar">
        <Segmented options={SECTION_OPTIONS} value={section.id} onChange={onSectionChange} label="Adhkar set" />
        <Segmented size="sm" options={LANG_OPTIONS} value={lang} onChange={onLangChange} label="Translation language" className="wr-lang" />
      </div>
      <Progress value={section.items.length ? done / section.items.length : 0} label={`${section.title} progress`} className="wr-block-bar" />
      <div className="wr-dhikr-list">
        {section.items.map((item) => (
          <AdhkarCard
            key={item.id}
            item={item}
            lang={lang}
            count={counts[item.id] || 0}
            onCount={() => onCount(item)}
            onOpenQuranRef={onOpenQuranRef}
          />
        ))}
      </div>
    </section>
  );
}
