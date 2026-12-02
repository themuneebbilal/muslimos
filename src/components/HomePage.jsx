import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Page, Card, IconBadge, Pill, Progress, Button, Ornament } from './ui';
import usePrayerSchedule from '../hooks/usePrayerSchedule';
import { getHijriDate, getHijriDateParts } from '../utils/prayerCalc';
import { calculateQibla } from '../utils/qiblaCalc';
import { getRecentDays, getStreakData } from '../utils/streakTracker';
import { getKhatmData } from '../utils/khatmTracker';
import { getUpcomingEvents } from '../data/islamicCalendar';
import { GUIDES } from '../data/guides';
import SURAHS_META from '../data/surahMeta';
import { safeGetJSON } from '../utils/safeStorage';
import { formatHomeGregorianDate, getHomeGreeting, getRamadanProgress } from '../utils/homePageUtils';
import {
  IconCalendar,
  IconCheck,
  IconCrescent,
  IconForward,
  IconHadith,
  IconJournal,
  IconLearn,
  IconQuran,
  IconShare,
  IconWorship,
} from './Icons';
import PrayerHero from './home/PrayerHero';
import StarMedallion from './quran/StarMedallion';
import { QiblaCard, TodayChecklist } from './home/HomeRail';
import {
  DAILY_VERSES,
  computeSchedule,
  distanceToKaabaKm,
  formatDaysUntil,
  localMinutes,
  placeName,
  readPrayerLog,
  todayKey,
  writePrayerLog,
} from './home/homeData';
import '../styles/pages/home.css';

const SHORTCUTS = [
  { id: 'worship', title: 'Dhikr & Tasbeeh', sub: 'Counter, morning and evening adhkar', tone: 'accent', Icon: IconWorship },
  { id: 'hadith', title: 'Hadith', sub: 'Kutub al-Sittah and more collections', tone: 'gold', Icon: IconHadith },
  { id: 'learn', title: 'Learn', sub: 'Step-by-step guides for worship', tone: 'sky', Icon: IconLearn, meta: `${GUIDES.length} guides` },
  { id: 'journal', title: 'Journal', sub: 'How was your day? Tap to reflect', tone: 'rose', Icon: IconJournal },
];

const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

/** Splits a multi-ayah string on U+06DD and puts a gold star medallion with the ayah number between parts. */
function AyahText({ text, firstAyah }) {
  const parts = text.split(/\s*۝\s*/);
  return parts.map((part, i) => (
    <React.Fragment key={i}>
      {part}
      {i < parts.length - 1 && (
        <>
          {' '}
          <StarMedallion variant="ayah" className="home-ayah-star" label={`End of ayah ${firstAyah + i}`}>
            {toArabicDigits(firstAyah + i)}
          </StarMedallion>
          {' '}
        </>
      )}
    </React.Fragment>
  ));
}

function KhatmRing({ pct }) {
  const c = 2 * Math.PI * 22;
  return (
    <svg className="home-ring" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r="22" className="home-ring-bg" />
      <circle
        cx="26" cy="26" r="22"
        className="home-ring-fill"
        strokeDasharray={c}
        strokeDashoffset={c - (c * pct) / 100}
      />
    </svg>
  );
}

export default function HomePage({ location, calcMethodIdx, onNavigate, onOpenSurah }) {
  const { times, next, countdown, now } = usePrayerSchedule(location, calcMethodIdx, 1000);

  // Minute-level state is re-derived once per minute, not every second.
  const minuteTick = Math.floor(now / 60000);
  const schedule = useMemo(
    () => computeSchedule(times, localMinutes(minuteTick * 60000, location.tz)),
    [times, minuteTick, location.tz],
  );

  const dayKey = new Date(now).toDateString();
  const greeting = useMemo(() => getHomeGreeting(), [minuteTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const gregorianDate = useMemo(() => formatHomeGregorianDate(), [dayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const hijriDate = useMemo(() => getHijriDate(location), [location, dayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const hijriParts = useMemo(() => getHijriDateParts(location), [location, dayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const ramadan = useMemo(() => getRamadanProgress(hijriParts), [hijriParts]);
  const city = placeName(location);

  const qibla = useMemo(() => Math.round(calculateQibla(location.lat, location.lng)) % 360, [location.lat, location.lng]);
  const distanceKm = useMemo(() => distanceToKaabaKm(location.lat, location.lng), [location.lat, location.lng]);

  const verse = useMemo(() => {
    const d = new Date();
    const dayOfYear = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
    return DAILY_VERSES[dayOfYear % DAILY_VERSES.length];
  }, [dayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastRead = useMemo(() => safeGetJSON('mos_lastRead', null), []);
  const lastMeta = lastRead?.surah ? SURAHS_META.find((s) => s.n === Number(lastRead.surah)) : null;
  const streak = useMemo(() => getStreakData(), []);
  const khatm = useMemo(() => getKhatmData(), []);
  const week = useMemo(() => getRecentDays(7), [dayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const weekRead = week.filter((d) => d.read).length;

  const upcoming = useMemo(() => getUpcomingEvents(hijriParts.day, hijriParts.month, 3), [hijriParts]);

  // Prayer checklist, stored per local day under mos_prayer_log_<YYYY-MM-DD>.
  const logKey = todayKey(now);
  const [prayerLog, setPrayerLog] = useState(() => ({ key: logKey, done: readPrayerLog(logKey) }));
  useEffect(() => {
    if (prayerLog.key !== logKey) setPrayerLog({ key: logKey, done: readPrayerLog(logKey) });
  }, [logKey, prayerLog.key]);
  const togglePrayer = useCallback((name) => {
    setPrayerLog((prev) => {
      const done = prev.done.includes(name) ? prev.done.filter((n) => n !== name) : [...prev.done, name];
      writePrayerLog(prev.key, done);
      return { ...prev, done };
    });
  }, []);

  const [copied, setCopied] = useState(false);
  const shareVerse = useCallback(async () => {
    const text = `${verse.a}\n\n"${verse.e}"\n(Quran, ${verse.r})`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Ayah of the day', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* share cancelled or clipboard unavailable */
    }
  }, [verse]);

  const lastAyah = Number(lastRead?.ayah) || 1;
  const readingPct = lastMeta ? Math.min(1, lastAyah / lastMeta.v) : 0;

  return (
    <Page className="home">
      {/* Row 1: header */}
      <header className="home-header">
        <h1 className="home-title">
          {greeting}
          <span className="home-title-place">{city ? `in ${city}` : 'Prayer times for your location'}</span>
        </h1>
        <div className="home-dates">
          <div className="home-date-hijri">
            <IconCrescent size={16} aria-hidden="true" />
            <span>{hijriDate}</span>
          </div>
          <div className="home-date-greg">{gregorianDate}</div>
        </div>
      </header>

      {/* Row 2: prayer hero + rail */}
      <div className="home-row home-row-hero">
        <PrayerHero
          times={times}
          next={next}
          countdown={countdown}
          schedule={schedule}
          onOpenSchedule={() => onNavigate('prayers')}
        />
        <div className="home-rail">
          <QiblaCard bearing={qibla} distanceKm={distanceKm} onOpen={() => onNavigate('qibla')} />
          <TodayChecklist times={times} schedule={schedule} done={prayerLog.done} onToggle={togglePrayer} />
        </div>
      </div>

      {/* Row 3: Quran + ayah of the day */}
      <div className="home-row home-row-read">
        <Card className="home-continue" padding="lg">
          <div className="home-card-eyebrow">{lastMeta ? 'Continue reading' : 'Start reading'}</div>
          <div className="home-continue-main">
            <div className="home-continue-copy">
              <h2 className="home-continue-title">{lastMeta ? lastMeta.nm : 'Al-Fatihah'}</h2>
              <div className="home-continue-sub ui-tabular">
                {lastMeta
                  ? `Surah ${lastMeta.n} · Ayah ${lastAyah} of ${lastMeta.v}`
                  : 'Surah 1 · The Opening · 7 ayahs'}
              </div>
            </div>
            <div className="home-continue-ar" lang="ar" aria-hidden="true">
              {lastMeta ? lastMeta.ar : 'الفاتحة'}
            </div>
          </div>
          {lastMeta ? (
            <Progress value={readingPct} label="Progress through this surah" className="home-continue-bar" />
          ) : (
            <p className="home-continue-hint">
              Open any surah and your place is saved as you read, so you can pick up here next time.
            </p>
          )}
          <div className="home-continue-foot">
            <span className="home-continue-khatm ui-tabular">
              Khatm {khatm.pct}% · {khatm.completedSurahs}/{khatm.totalSurahs} surahs
            </span>
            <div className="home-actions">
              <Button variant="ghost" size="sm" onClick={() => onNavigate('quran')}>All surahs</Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => (lastMeta ? onOpenSurah(lastMeta.n, lastAyah) : onOpenSurah(1, null))}
              >
                <IconQuran size={16} /> {lastMeta ? 'Continue' : 'Begin'}
              </Button>
            </div>
          </div>
        </Card>

        <Card className="home-ayah" padding="lg">
          <div className="home-ayah-head">
            <div className="home-card-eyebrow">Ayah of the day</div>
            <span className="home-ayah-ref">{verse.r}</span>
          </div>
          <p className="home-ayah-ar ui-arabic" lang="ar"><AyahText text={verse.a} firstAyah={verse.ay} /></p>
          <p className="home-ayah-en">{verse.e}</p>
          <p className="home-ayah-ur ui-urdu" lang="ur">{verse.u}</p>
          <div className="home-actions home-ayah-actions">
            <Button variant="ghost" size="sm" onClick={() => onOpenSurah(verse.s, verse.ay)}>
              Read in context <IconForward size={14} />
            </Button>
            <Button variant="secondary" size="sm" onClick={shareVerse}>
              {copied ? <><IconCheck size={14} /> Copied</> : <><IconShare size={14} /> Share</>}
            </Button>
          </div>
        </Card>
      </div>

      {/* Row 4: shortcuts */}
      <nav className="home-tiles" aria-label="Shortcuts">
        {SHORTCUTS.map(({ id, title, sub, tone, Icon, meta }) => (
          <Card key={id} className="home-tile" onClick={() => onNavigate(id)}>
            <span className="home-tile-top">
              <IconBadge tone={tone}><Icon size={20} /></IconBadge>
              {meta && <Pill tone="accent">{meta}</Pill>}
            </span>
            <span className="home-tile-title">{title}</span>
            <span className="home-tile-sub">{sub}</span>
          </Card>
        ))}
      </nav>

      {/* Row 5: upcoming + progress */}
      <div className="home-row home-row-journey">
        <Card className="home-upcoming">
          <div className="home-card-headrow">
            <h2 className="home-card-title">Upcoming</h2>
            <button type="button" className="ui-section-action" onClick={() => onNavigate('calendar')}>
              Calendar
            </button>
          </div>

          {ramadan.isRamadan && (
            <div className="home-ramadan">
              <div className="home-ramadan-row">
                <span>Ramadan</span>
                <span className="ui-tabular">Day {ramadan.day} of 30</span>
              </div>
              <Progress value={ramadan.day / 30} label="Ramadan progress" />
            </div>
          )}

          <ul className="home-events">
            {upcoming.map((ev) => {
              const isEid = ev.name.startsWith('Eid');
              return (
                <li key={`${ev.month}-${ev.day}`} className={`home-event${isEid ? ' is-eid' : ''}`}>
                  <IconBadge tone={isEid ? 'gold' : 'neutral'} size="sm">
                    {isEid ? <IconCrescent size={16} /> : <IconCalendar size={16} />}
                  </IconBadge>
                  <div className="home-event-copy">
                    <div className="home-event-name">
                      {ev.name.replace(/-/g, '\u2011')}
                      <span className="home-event-ar" lang="ar">{ev.nameAr}</span>
                    </div>
                    <div className="home-event-desc">{ev.desc.replace(/-/g, '\u2011')}</div>
                  </div>
                  <span className={`home-event-when ui-tabular${ev.daysUntil <= 0 ? ' is-today' : ''}`}>
                    {formatDaysUntil(ev.daysUntil)}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="home-stats">
          <h2 className="home-card-title">Your progress</h2>
          <div className="home-stats-grid">
            <div className="home-stat">
              <div className="home-stat-label">Reading streak</div>
              <div className="home-stat-value ui-tabular">
                {streak.current}<small>{streak.current === 1 ? 'day' : 'days'}</small>
              </div>
              <div className="home-stat-hint ui-tabular">Longest {streak.longest || 0}</div>
            </div>
            <div className="home-stat">
              <div className="home-stat-label">Khatm</div>
              <div className="home-stat-ringwrap">
                <KhatmRing pct={khatm.pct} />
                <span className="home-stat-ringtext ui-tabular">{khatm.pct}%</span>
              </div>
              <div className="home-stat-hint ui-tabular">{khatm.completedSurahs} of {khatm.totalSurahs} surahs</div>
            </div>
            <div className="home-stat">
              <div className="home-stat-label">Prayed today</div>
              <div className="home-stat-value ui-tabular">
                {prayerLog.done.length}<small>/5</small>
              </div>
              <div className="home-stat-hint">From your checklist</div>
            </div>
          </div>
          <div className="home-week">
            <div className="home-week-head">
              <span>Quran reading this week</span>
              <strong className="ui-tabular">{weekRead}/7 days</strong>
            </div>
            <ol className="home-week-days">
              {week.map((d, i) => (
                <li
                  key={d.date}
                  className={`home-week-day${d.read ? ' is-read' : ''}${i === week.length - 1 ? ' is-today' : ''}`}
                >
                  <span className="home-week-dot">{d.read && <IconCheck size={14} />}</span>
                  <span aria-hidden="true">{d.label}</span>
                  <span className="ui-sr-only">{`${d.date}: ${d.read ? 'read' : 'not read'}`}</span>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </div>

      {/* Closing line */}
      <footer className="home-closing">
        <Ornament />
        <p className="home-closing-ar" lang="ar">خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ</p>
        <p className="home-closing-en">
          “The best of you are those who are best to their families.”
          <span className="home-closing-ref">Jami at-Tirmidhi 3895</span>
        </p>
      </footer>
    </Page>
  );
}
