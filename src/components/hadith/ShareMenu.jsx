// One copy/share menu for every hadith surface (hero, collection items, search).
// The popover renders in a portal with fixed positioning so it is never clipped
// by a card's overflow or by content-visibility paint containment.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconButton } from '../ui';
import { IconCopy, IconImage, IconShare } from '../Icons';
import { shareHadithAsImage, shareText } from '../../utils/shareImage';
import '../../styles/pages/hadith.css';

export function hadithTranslation(hadith, lang) {
  return lang === 'ur' && hadith.urdu ? hadith.urdu : hadith.english;
}

export function hadithShareText(hadith, lang) {
  return `${hadith.arabic}\n\n"${hadithTranslation(hadith, lang)}"\n\n— ${hadith.reference}`;
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const MENU_W = 228;

export default function ShareMenu({ hadith, lang = 'en', label = 'Share options', className, onHero = false }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const close = useCallback((refocus) => {
    setOpen(false);
    setPos(null);
    if (refocus) triggerRef.current?.querySelector('button')?.focus();
  }, []);

  // Place the menu below the trigger, or above it when there is no room.
  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const h = menuRef.current?.offsetHeight || 196;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let top = r.bottom + 6;
    if (top + h > vh - 8) top = Math.max(8, r.top - h - 6);
    const left = Math.min(Math.max(8, r.right - MENU_W), vw - MENU_W - 8);
    setPos({ top, left });
  }, [open]);

  // Move focus into the menu once it is positioned (hidden elements cannot take focus).
  useEffect(() => {
    if (open && pos) menuRef.current?.querySelector('button')?.focus();
  }, [open, pos]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (menuRef.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return;
      close(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = Array.from(menuRef.current?.querySelectorAll('button') || []);
        if (!items.length) return;
        e.preventDefault();
        const i = items.indexOf(document.activeElement);
        const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[next].focus();
      }
    };
    const onScroll = () => close(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open, close]);

  const run = (fn) => async () => {
    close(true);
    await fn();
  };

  const actions = [
    { key: 'ar', icon: <IconCopy size={16} />, label: 'Copy Arabic', fn: () => copyToClipboard(hadith.arabic) },
    { key: 'tr', icon: <IconCopy size={16} />, label: 'Copy translation', fn: () => copyToClipboard(hadithTranslation(hadith, lang)) },
    { key: 'txt', icon: <IconShare size={16} />, label: 'Share text', fn: () => shareText(hadithShareText(hadith, lang), hadith.reference) },
    { key: 'img', icon: <IconImage size={16} />, label: 'Share as image', fn: () => shareHadithAsImage(hadith.arabic, hadithTranslation(hadith, lang), hadith.reference, lang) },
  ];

  return (
    <>
      <span ref={triggerRef} className="hd-menu-anchor">
      <IconButton
        label={label}
        variant="ghost"
        size="sm"
        active={open}
        aria-haspopup="menu"
        aria-expanded={open}
        className={[onHero && 'hd-hero-btn', className].filter(Boolean).join(' ')}
        onClick={() => setOpen((v) => !v)}
      >
        <IconShare size={17} />
      </IconButton>
      </span>
      {open && createPortal(
        <div
          ref={menuRef}
          className="hd-menu"
          role="menu"
          aria-label={label}
          style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden' }}
        >
          {actions.map((a) => (
            <button key={a.key} type="button" role="menuitem" className="hd-menu-item" onClick={run(a.fn)}>
              {a.icon}
              <span>{a.label}</span>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
