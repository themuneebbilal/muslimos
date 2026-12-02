import React, { memo } from 'react';
import { cx } from '../ui';
import { IconPlay, IconPause, IconBookmark, IconBookmarkFilled, IconCopy, IconMenu, IconShare, IconImage, IconHeart, IconCollection, IconChevronDown } from '../Icons';
import { toArabicNum } from '../../utils/ayahMapping';
import { TAFSEER_EDITIONS } from '../../utils/tafseerApi';
import StarMedallion from './StarMedallion';
import { tokenizeArabicWords } from './searchIndex';

function TafseerBlock({ verse, edition, text, error, expanded, onAction }) {
  const label = TAFSEER_EDITIONS.find((e) => e.id === edition)?.label || 'Tafseer';
  const isArabic = edition.startsWith('ar.');
  const arabicScript = isArabic || edition.includes('urdu');
  if (error) {
    return (
      <div className="qr-tafseer is-error" role="status">
        <span>{error}</span>
        <button type="button" className="qr-link" onClick={() => onAction('retryTafseer', verse)}>Retry</button>
      </div>
    );
  }
  if (!text) {
    return (
      <div className="qr-tafseer" aria-busy="true">
        <div className="qr-tafseer-label">{label}</div>
        <div className="ui-skeleton qr-skel" />
        <div className="ui-skeleton qr-skel" />
        <div className="ui-skeleton qr-skel short" />
      </div>
    );
  }
  const long = text.length > 300;
  return (
    <div className="qr-tafseer">
      <div className="qr-tafseer-label">{label}</div>
      <div
        className={cx('qr-tafseer-text', long && !expanded && 'is-collapsed', arabicScript && 'is-arabic-script')}
        dir={isArabic ? 'rtl' : undefined}
      >
        {text}
      </div>
      {long && (
        <button type="button" className="qr-link" aria-expanded={expanded} onClick={() => onAction('expandTafseer', verse)}>
          {expanded ? 'Show less' : 'Read more'}
          <IconChevronDown size={14} className={expanded ? 'qr-flip' : undefined} />
        </button>
      )}
    </div>
  );
}

function MenuItem({ icon, children, onClick }) {
  return (
    <button type="button" role="menuitem" className="qr-menu-item" onClick={onClick}>
      {icon}<span>{children}</span>
    </button>
  );
}

/**
 * One ayah. Memoised: only re-renders when its own props change.
 * Keeps class `ayah-card` (+ `active` while its audio plays) and the
 * `surah.ayah` reference in its text.
 */
const AyahCard = memo(function AyahCard({
  verse,
  idx,
  surah,
  isActive,
  activeWordIdx,
  lang,
  showTrans,
  showTafseer,
  tafseerEdition,
  tafseerText,
  tafseerError,
  tafseerExpanded,
  isBookmarked,
  isFavorited,
  menuOpen,
  onAction,
  registerEl,
  setActiveWordEl,
}) {
  const ref = `${surah}:${verse.vn}`;
  const translation = lang === 'en' ? verse.en : (verse.ur || verse.en);
  const isUrdu = lang === 'ur' && !!verse.ur;

  return (
    <article
      ref={(el) => registerEl(verse.abs, el)}
      className={cx('ayah-card', 'qr-ayah', isActive && 'active', menuOpen && 'menu-open')}
      aria-label={`Ayah ${ref}`}
    >
      <div className="qr-ayah-bar">
        <span className="qr-ayah-ref ui-tabular">{surah}.{verse.vn}</span>
        <div className="qr-ayah-tools">
          <button
            type="button"
            className={cx('qr-tool', isActive && 'is-on')}
            onClick={() => onAction('play', verse, idx)}
            aria-label={`Play ayah ${ref}`}
            aria-pressed={isActive}
            title={isActive ? 'Pause' : 'Play'}
          >
            {isActive ? <IconPause size={16} /> : <IconPlay size={16} />}
          </button>
          <button
            type="button"
            className={cx('qr-tool', isBookmarked && 'is-gold')}
            onClick={() => onAction('bookmark', verse)}
            aria-label={isBookmarked ? `Remove bookmark ${ref}` : `Bookmark ${ref}`}
            aria-pressed={isBookmarked}
            title={isBookmarked ? 'Bookmarked' : 'Bookmark'}
          >
            {isBookmarked ? <IconBookmarkFilled size={16} /> : <IconBookmark size={16} />}
          </button>
          <button
            type="button"
            className="qr-tool"
            onClick={() => onAction('share', verse)}
            aria-label={`Share ayah ${ref}`}
            title="Share"
          >
            <IconShare size={16} />
          </button>
          <div className="qr-menu-wrap">
            <button
              type="button"
              className={cx('qr-tool', menuOpen && 'is-on')}
              onClick={(e) => { e.stopPropagation(); onAction('menu', verse); }}
              aria-label={`More for ayah ${ref}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              title="More"
            >
              <IconMenu size={16} />
            </button>
            {menuOpen && (
              <div className="qr-menu" role="menu" onClick={(e) => e.stopPropagation()}>
                <MenuItem icon={<IconPlay size={15} />} onClick={() => onAction('playFrom', verse, idx)}>Play from here</MenuItem>
                <MenuItem icon={<IconCopy size={15} />} onClick={() => onAction('copyArabic', verse)}>Copy Arabic</MenuItem>
                <MenuItem icon={<IconCopy size={15} />} onClick={() => onAction('copyTranslation', verse)}>Copy translation</MenuItem>
                <MenuItem icon={<IconImage size={15} />} onClick={() => onAction('shareImage', verse)}>Share as image</MenuItem>
                <div className="qr-menu-sep" />
                <MenuItem icon={<IconHeart size={15} fill={isFavorited ? 'currentColor' : 'none'} />} onClick={() => onAction('favorite', verse)}>
                  {isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
                </MenuItem>
                <MenuItem icon={<IconCollection size={15} />} onClick={() => onAction('collect', verse)}>Save to collection…</MenuItem>
                <div className="qr-menu-sep" />
                <MenuItem icon={<span className="qr-menu-glyph">Aa</span>} onClick={() => onAction('toggleTrans', verse)}>
                  {showTrans ? 'Hide translation' : 'Show translation'}
                </MenuItem>
                <MenuItem icon={<span className="qr-menu-glyph">تف</span>} onClick={() => onAction('toggleTafseer', verse)}>
                  {showTafseer ? 'Hide tafseer' : 'Show tafseer'}
                </MenuItem>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="qr-ayah-ar" lang="ar" dir="rtl">
        {isActive ? (
          tokenizeArabicWords(verse.ar).tokens.map(({ token, highlightable }, wi, words) => (
            <span
              key={wi}
              ref={wi === activeWordIdx ? setActiveWordEl : null}
              className={cx('karaoke-word', highlightable && wi === activeWordIdx && 'active', highlightable && wi < activeWordIdx && 'read')}
            >
              {token}{wi < words.length - 1 ? ' ' : ''}
            </span>
          ))
        ) : verse.ar}
        {' '}
        <StarMedallion variant="ayah" label={`Ayah ${verse.vn}`}>{toArabicNum(verse.vn)}</StarMedallion>
      </p>

      {showTrans && (
        isUrdu ? (
          <p className="qr-ayah-tr is-ur" lang="ur" dir="rtl">{translation}</p>
        ) : (
          <p className="qr-ayah-tr" lang="en">{translation}</p>
        )
      )}

      {showTafseer && (
        <TafseerBlock
          verse={verse}
          edition={tafseerEdition}
          text={tafseerText}
          error={tafseerError}
          expanded={tafseerExpanded}
          onAction={onAction}
        />
      )}
    </article>
  );
});

export default AyahCard;
