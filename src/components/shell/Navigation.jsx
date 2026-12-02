// App navigation: desktop sidebar / mobile drawer, mobile tab bar and top bar.
import React, { useEffect, useRef, useState } from 'react';
import {
  IconBack,
  IconCalendar,
  IconClose,
  IconCompass,
  IconHadith,
  IconHamburger,
  IconHeart,
  IconHome,
  IconJournal,
  IconLearn,
  IconMoon,
  IconMore,
  IconQuran,
  IconSettings,
  IconSun,
  IconWorship,
  IconClock,
} from '../Icons';
import usePrayerSchedule from '../../hooks/usePrayerSchedule';
import { formatHomeLocation } from '../../utils/homePageUtils';
import { cx } from '../ui';

export const NAV_GROUPS = [
  {
    label: 'Today',
    items: [
      { id: 'home', label: 'Home', Icon: IconHome },
      { id: 'prayers', label: 'Prayer Times', Icon: IconClock },
      { id: 'qibla', label: 'Qibla', Icon: IconCompass },
    ],
  },
  {
    label: 'Read',
    items: [
      { id: 'quran', label: 'Al-Quran', Icon: IconQuran },
      { id: 'hadith', label: 'Hadith', Icon: IconHadith },
      { id: 'learn', label: 'Learn', Icon: IconLearn },
    ],
  },
  {
    label: 'Practice',
    items: [
      { id: 'worship', label: 'Worship', Icon: IconWorship },
      { id: 'journal', label: 'Journal', Icon: IconJournal },
      { id: 'calendar', label: 'Calendar', Icon: IconCalendar },
    ],
  },
];

const FOOT_ITEMS = [
  { id: 'settings', label: 'Settings', Icon: IconSettings },
  { id: 'about', label: 'About MuslimOS', Icon: IconHeart },
];

export const PAGE_TITLES = {
  home: 'MuslimOS',
  prayers: 'Prayer Times',
  qibla: 'Qibla',
  quran: 'Al-Quran',
  hadith: 'Hadith',
  learn: 'Learn',
  worship: 'Worship',
  journal: 'Journal',
  calendar: 'Islamic Calendar',
  settings: 'Settings',
  about: 'About',
};

export function BrandMark({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12S6.75 21.5 12 21.5c1.34 0 2.62-.28 3.78-.8C11.28 19.53 8.2 16.11 8.2 12s3.08-7.53 7.58-8.7A9.42 9.42 0 0012 2.5z"
        fill="currentColor"
      />
      <path d="M17.6 7.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z" fill="currentColor" />
    </svg>
  );
}

function SideNextPrayer({ location, calcMethodIdx, onOpen }) {
  const { next, countdown } = usePrayerSchedule(location, calcMethodIdx, 30000);
  const [h, m] = countdown.split(':');
  const remaining = Number(h) > 0 ? `in ${Number(h)}h ${Number(m)}m` : `in ${Number(m)}m`;
  return (
    <button type="button" className="ui-side-prayer" onClick={onOpen}>
      <span>
        <span className="ui-side-prayer-label" style={{ display: 'block' }}>Next prayer</span>
        <span className="ui-side-prayer-name" style={{ display: 'block' }}>{next.name}</span>
      </span>
      <span className="ui-side-prayer-time">
        <strong>{next.label}</strong>
        {remaining}
      </span>
    </button>
  );
}

/**
 * Sidebar on desktop (always visible), slide-in drawer on mobile.
 */
export function Sidebar({ open, onClose, activePage, onNavigate, location, calcMethodIdx, theme, onThemeChange }) {
  const asideRef = useRef(null);
  const touchStartX = useRef(null);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (isDesktop || !open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    const firstButton = asideRef.current?.querySelector('button');
    firstButton?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, isDesktop, onClose]);

  const hidden = !isDesktop && !open;

  const item = ({ id, label, Icon }) => (
    <button
      key={id}
      type="button"
      className={cx('ui-side-item', activePage === id && 'active')}
      aria-current={activePage === id ? 'page' : undefined}
      onClick={() => onNavigate(id)}
    >
      <Icon size={19} />
      <span>{label}</span>
    </button>
  );

  return (
    <>
      <div className={cx('ui-side-overlay', open && 'open')} onClick={onClose} aria-hidden="true" />
      <aside
        ref={asideRef}
        className={cx('ui-side', open && 'open')}
        aria-label="Main navigation"
        aria-hidden={hidden || undefined}
        inert={hidden ? '' : undefined}
        role={!isDesktop ? 'dialog' : undefined}
        aria-modal={!isDesktop && open ? 'true' : undefined}
        onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          const start = touchStartX.current;
          const end = e.changedTouches[0]?.clientX ?? 0;
          if (start !== null && start - end > 60) onClose();
          touchStartX.current = null;
        }}
      >
        <div className="ui-side-head">
          <span className="ui-brand-mark"><BrandMark size={20} /></span>
          <div>
            <div className="ui-brand-name">MuslimOS</div>
            <div className="ui-brand-sub">Prayer · Quran · Remembrance</div>
          </div>
          <button type="button" className="ui-icon-btn sm ui-side-close" aria-label="Close menu" onClick={onClose}>
            <IconClose size={16} />
          </button>
        </div>

        <SideNextPrayer location={location} calcMethodIdx={calcMethodIdx} onOpen={() => onNavigate('prayers')} />

        <nav className="ui-side-scroll" aria-label="Sections">
          {NAV_GROUPS.map((group) => (
            <div className="ui-side-group" key={group.label}>
              <div className="ui-side-group-label">{group.label}</div>
              {group.items.map(item)}
            </div>
          ))}
          <div className="ui-side-group">
            <div className="ui-side-group-label">App</div>
            {FOOT_ITEMS.map(item)}
          </div>
        </nav>

        <div className="ui-side-foot">
          <div className="ui-side-foot-meta">
            <strong>{formatHomeLocation(location)}</strong>
            Made for the Ummah
          </div>
          <div className="ui-side-theme" role="radiogroup" aria-label="Theme">
            {[
              { value: 'light', label: 'Light theme', Icon: IconSun },
              { value: 'dark', label: 'Dark theme', Icon: IconMoon },
              { value: 'auto', label: 'Automatic theme (dark after Isha)', Icon: IconClock },
            ].map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={theme === value}
                aria-label={label}
                title={label}
                className={theme === value ? 'active' : undefined}
                onClick={() => onThemeChange(value)}
              >
                <Icon size={15} />
              </button>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}

const TABS = [
  { id: 'home', label: 'Home', Icon: IconHome },
  { id: 'prayers', label: 'Prayer', Icon: IconClock },
  { id: 'quran', label: 'Quran', Icon: IconQuran },
  { id: 'worship', label: 'Worship', Icon: IconWorship },
];
const TAB_IDS = new Set(TABS.map((t) => t.id));

/** Mobile bottom tab bar. "More" opens the drawer. */
export function TabBar({ activePage, onNavigate, onOpenMore, moreOpen }) {
  const moreActive = moreOpen || !TAB_IDS.has(activePage);
  return (
    <nav className="ui-tabbar" aria-label="Primary">
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          className={cx('ui-tab', activePage === id && !moreOpen && 'active')}
          aria-current={activePage === id ? 'page' : undefined}
          onClick={() => onNavigate(id)}
        >
          <span className="ui-tab-icon"><Icon size={21} /></span>
          <span>{label}</span>
        </button>
      ))}
      <button
        type="button"
        className={cx('ui-tab', moreActive && 'active')}
        aria-label="More"
        aria-expanded={!!moreOpen}
        onClick={onOpenMore}
      >
        <span className="ui-tab-icon"><IconMore size={21} /></span>
        <span>More</span>
      </button>
    </nav>
  );
}

/** Mobile top bar: brand on home, back + title elsewhere. Title fades in on scroll. */
export function TopBar({ page, title, onBack, onOpenMenu }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [page]);

  const isHome = page === 'home';
  return (
    <div className={cx('ui-topbar', (scrolled || isHome) && 'scrolled')}>
      {isHome ? (
        <div className="ui-topbar-brand">
          <span className="ui-brand-mark" style={{ width: 32, height: 32, borderRadius: 10 }}><BrandMark size={17} /></span>
          MuslimOS
        </div>
      ) : (
        <>
          <button type="button" className="ui-icon-btn ghost" aria-label="Back" onClick={onBack}>
            <IconBack size={20} />
          </button>
          <div className="ui-topbar-title">{title}</div>
        </>
      )}
      <button type="button" className="ui-icon-btn ghost" aria-label="Open menu" onClick={onOpenMenu}>
        <IconHamburger size={20} />
      </button>
    </div>
  );
}
