// A single hadith in a reading list: number, chapter, Arabic, translation,
// then reference, grade and actions (bookmark, copy, share).
import React, { useEffect, useState } from 'react';
import { IconButton, Pill } from '../ui';
import { IconBookmark, IconBookmarkFilled, IconCheck, IconCopy } from '../Icons';
import ShareMenu, { copyToClipboard, hadithShareText } from './ShareMenu';

function gradeTone(grade) {
  const g = (grade || '').toLowerCase();
  if (g.includes('sahih')) return 'accent';
  if (g.includes('hasan')) return 'gold';
  if (g.includes('da') || g.includes('weak') || g.includes('mawdu')) return 'rose';
  return undefined;
}

export default function HadithItem({ hadith, lang = 'en', bookmarked, onToggleBookmark, showChapter = true }) {
  const [copied, setCopied] = useState(false);
  const showUrdu = lang === 'ur' && !!hadith.urdu;

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  async function handleCopy() {
    if (await copyToClipboard(hadithShareText(hadith, lang))) setCopied(true);
  }

  return (
    <article className="hd-item">
      <div className="hd-item-head">
        <span className="hd-num ui-tabular" aria-label={`Hadith ${hadith.number}`}>{hadith.number}</span>
        {showChapter && hadith.chapter && <span className="hd-item-chapter">{hadith.chapter}</span>}
      </div>

      {hadith.arabic && (
        <p className="ui-arabic hd-item-ar" lang="ar" dir="rtl">{hadith.arabic}</p>
      )}

      {showUrdu ? (
        <p className="ui-urdu hd-item-ur" lang="ur" dir="rtl">{hadith.urdu}</p>
      ) : (
        <p className="hd-item-en">{hadith.english}</p>
      )}
      {lang === 'ur' && !hadith.urdu && (
        <p className="hd-item-note">Urdu translation is not available for this hadith yet.</p>
      )}

      <footer className="hd-item-foot">
        <div className="hd-item-ref">
          <span className="hd-item-ref-text">
            {String(hadith.reference || '').split(/,\s*/).map((part, i, all) => (
              <span key={i} className="hd-item-ref-part">{part}{i < all.length - 1 ? ', ' : ''}</span>
            ))}
          </span>
          {hadith.grade && <Pill tone={gradeTone(hadith.grade)}>{hadith.grade}</Pill>}
        </div>
        <div className="hd-item-actions">
          {onToggleBookmark && (
            <IconButton
              label={bookmarked ? 'Remove from saved' : 'Save hadith'}
              variant="ghost"
              size="sm"
              active={bookmarked}
              aria-pressed={!!bookmarked}
              onClick={() => onToggleBookmark(hadith.id)}
            >
              {bookmarked ? <IconBookmarkFilled size={17} /> : <IconBookmark size={17} />}
            </IconButton>
          )}
          <IconButton label={copied ? 'Copied' : 'Copy hadith'} variant="ghost" size="sm" onClick={handleCopy}>
            {copied ? <IconCheck size={17} /> : <IconCopy size={17} />}
          </IconButton>
          <ShareMenu hadith={hadith} lang={lang} label={`Share hadith ${hadith.number}`} />
        </div>
      </footer>
      <span className="ui-sr-only" aria-live="polite">{copied ? 'Copied to clipboard' : ''}</span>
    </article>
  );
}
