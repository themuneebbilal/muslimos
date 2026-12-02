import React, { useMemo, useState } from 'react';
import { formatTime, getHijriDate, CALC_METHODS } from '../utils/prayerCalc';
import { calculateQibla, cardinalFor } from '../utils/qiblaCalc';
import { formatHomeLocation } from '../utils/homePageUtils';
import usePrayerSchedule from '../hooks/usePrayerSchedule';
import { IconCrescent, IconSunrise, IconSun, IconMoon, IconCompass, IconSettings, IconForward, IconCheck } from './Icons';
import { Page, PageHeader, Hero, Card, List, ListRow, Pill, Sheet, cx } from './ui';
import '../styles/pages/prayer.css';

const DAY_MIN = 1440;

const PRAYERS = [
  { key: 'Fajr', ar: 'الفجر', icon: IconCrescent, tone: 'sky' },
  { key: 'Sunrise', ar: 'الشروق', icon: IconSunrise, tone: 'gold' },
  { key: 'Dhuhr', ar: 'الظهر', icon: IconSun, tone: 'gold' },
  { key: 'Asr', ar: 'العصر', icon: IconSun, tone: 'gold' },
  { key: 'Maghrib', ar: 'المغرب', icon: IconMoon, tone: 'rose' },
  { key: 'Isha', ar: 'العشاء', icon: IconMoon, tone: 'sky' },
];

const STATUS_LABEL = { passed: 'Passed', current: 'Now', next: 'Next', upcoming: 'Upcoming' };
const STATUS_TONE = { passed: undefined, current: 'accent', next: 'gold', upcoming: undefined };

const toDayMinutes = (hours) => ((Math.round(hours * 60) % DAY_MIN) + DAY_MIN) % DAY_MIN;

/** Minutes since local midnight in the location's time zone. */
function clockMinutes(nowMs, tz) {
  const d = new Date(nowMs);
  const utc = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
  const offset = typeof tz === 'number' ? tz * 60 : -d.getTimezoneOffset();
  return (((utc + offset) % DAY_MIN) + DAY_MIN) % DAY_MIN;
}

/**
 * Today's six rows, each with a status measured on today's clock only:
 * passed (window ended), current (inside the window), next (the next prayer
 * to begin), upcoming (later today). Isha's window runs to tomorrow's Fajr.
 */
function buildRows(times, nowMin, nextName) {
  return PRAYERS.map((p, i) => {
    const following = PRAYERS[i + 1];
    const start = toDayMinutes(times[p.key]);
    let end = following ? toDayMinutes(times[following.key]) : toDayMinutes(times.Fajr) + DAY_MIN;
    if (end <= start) end += DAY_MIN;

    let status = 'upcoming';
    if (nowMin >= end) status = 'passed';
    else if (nowMin >= start) status = 'current';
    else if (p.key === nextName) status = 'next';

    return {
      ...p,
      start,
      end,
      startH: times[p.key],
      endH: following ? times[following.key] : times.Fajr,
      status,
    };
  });
}

/**
 * Day timeline from today's Fajr to tomorrow's Fajr. Stops are evenly spaced
 * (Fajr and Sunrise are too close in real time to label legibly), and the
 * now-marker is interpolated inside the current window. Labels sit below the
 * track; the marker stays on the track so it never touches them.
 */
function DayTimeline({ rows, nowMin }) {
  const stops = rows.length; // segments: one per prayer window, Isha runs to next Fajr
  const fajr = rows[0].start;
  // Minutes elapsed since today's Fajr, wrapped into one cycle.
  const since = (((nowMin - fajr) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  let pos = 1;
  for (let i = 0; i < rows.length; i += 1) {
    const a = rows[i].start - fajr;
    const b = rows[i].end - fajr;
    if (since >= a && since < b) {
      pos = (i + (since - a) / Math.max(1, b - a)) / stops;
      break;
    }
  }
  const pct = (v) => `${(v * 100).toFixed(3)}%`;
  const marks = [
    ...rows.map((r, i) => ({ key: r.key, label: r.key, time: r.startH, status: r.status, at: i / stops })),
    { key: 'Fajr-next', label: 'Fajr', time: rows[0].startH, status: 'tomorrow', at: 1 },
  ];
  return (
    <div className="pt-timeline" aria-hidden="true">
      <div className="pt-timeline-track">
        <span className="pt-timeline-elapsed" style={{ width: pct(pos) }} />
        <span className="pt-timeline-now" style={{ left: pct(pos) }} />
      </div>
      <div className="pt-timeline-stops">
        {marks.map((m, i) => (
          <span
            key={m.key}
            className={cx('pt-timeline-stop', `is-${m.status}`, i === 0 && 'first', i === marks.length - 1 && 'last')}
            style={{ left: pct(m.at) }}
          >
            <span className="pt-timeline-dot" />
            <span className="pt-timeline-name">{m.label}</span>
            <span className="pt-timeline-time ui-tabular">{formatTime(m.time)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function PrayerTimesPage({ location, calcMethodIdx, onNavigate, onCalcMethodChange }) {
  const { times, next, countdown, now } = usePrayerSchedule(location, calcMethodIdx, 1000);
  const [methodOpen, setMethodOpen] = useState(false);
  const nowMin = clockMinutes(now, location.tz);
  const rows = useMemo(() => buildRows(times, nowMin, next.name), [times, nowMin, next.name]);

  const current = rows.find((r) => r.status === 'current');
  const beforeFajr = nowMin < rows[0].start;
  const hijri = getHijriDate(location);
  const gregorian = new Date(now).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const locationLabel = formatHomeLocation(location);
  const qibla = calculateQibla(location.lat, location.lng);
  const method = CALC_METHODS[calcMethodIdx] || CALC_METHODS[0];
  const nextMeta = PRAYERS.find((p) => p.key === next.name);

  // Night markers from today's times: the night runs from Maghrib to the next Fajr.
  const nightLen = ((times.Fajr + 24 - times.Maghrib) % 24 + 24) % 24;
  const nightRows = [
    { key: 'sunset', label: 'Sunset', note: 'Maghrib begins', time: times.Maghrib },
    { key: 'midnight', label: 'Islamic midnight', note: 'Midpoint of the night', time: times.Maghrib + nightLen / 2 },
    { key: 'third', label: 'Last third of the night', note: 'Best time for tahajjud', time: times.Maghrib + (nightLen * 2) / 3 },
  ];
  const nightHours = Number.isFinite(nightLen) ? `${Math.floor(nightLen)}h ${Math.round((nightLen % 1) * 60)}m` : '--';

  let nowLine = null;
  if (current?.key === 'Sunrise') nowLine = 'Forenoon · no obligatory prayer until Dhuhr';
  else if (current) nowLine = `${current.key} time until ${formatTime(current.endH)}`;
  else if (beforeFajr) nowLine = 'Isha time continues until Fajr';

  return (
    <Page className="pt-page">
      <PageHeader
        eyebrow="Today"
        title="Prayer Times"
        titleAr="مواقيت الصلاة"
        subtitle={`${gregorian} · ${locationLabel}`}
      />

      <Hero className="pt-hero">
        <div className="pt-hero-top">
          <div className="pt-hero-copy">
            <div className="pt-hero-eyebrow">Next prayer</div>
            <div className="pt-hero-name">
              <span>{next.name}</span>
              {nextMeta && <span className="pt-hero-ar" lang="ar">{nextMeta.ar}</span>}
            </div>
            <div className="pt-hero-at">{next.name} at {formatTime(next.time)}</div>
          </div>
          <div className="pt-hero-count">
            <div className="pt-hero-count-value ui-tabular" role="timer" aria-label={`Time until ${next.name}`}>{countdown}</div>
            {nowLine && <div className="pt-hero-now"><span className="pt-dot" aria-hidden="true" />{nowLine}</div>}
          </div>
        </div>
        <DayTimeline rows={rows} nowMin={nowMin} />
      </Hero>

      <div className="ui-split pt-split">
        <section className="pt-main" aria-label="Today's prayer times">
          <div className="pt-table" role="table" aria-label="Prayer times for today">
            <div className="pt-thead" role="row">
              <span role="columnheader">Prayer</span>
              <span role="columnheader" className="pt-th-time">Starts</span>
              <span role="columnheader" className="pt-th-time">Ends</span>
              <span role="columnheader" className="pt-th-status">Status</span>
            </div>
            {rows.map((r) => {
              const Icon = r.icon;
              return (
                <div key={r.key} role="row" className={cx('pt-row', `is-${r.status}`)}>
                  <span role="cell" className="pt-cell-name">
                    <span className={cx('ui-badge-icon', r.tone)} aria-hidden="true"><Icon size={18} /></span>
                    <span className="pt-name">
                      <span className="pt-name-en">{r.key}</span>
                      <span className="pt-name-ar" lang="ar">{r.ar}</span>
                    </span>
                  </span>
                  <span role="cell" className="pt-cell-start ui-tabular">{formatTime(r.startH)}</span>
                  <span role="cell" className="pt-cell-end ui-tabular">
                    <span className="pt-end-prefix">until </span>{formatTime(r.endH)}
                  </span>
                  <span role="cell" className="pt-cell-status">
                    <Pill tone={STATUS_TONE[r.status]} className={cx('pt-pill', `is-${r.status}`)}>{STATUS_LABEL[r.status]}</Pill>
                  </span>
                </div>
              );
            })}
          </div>
          <p className="pt-footnote">
            Calculated on this device. Asr uses the standard (Shafi'i) shadow length; Sunrise marks the end of Fajr.
          </p>
        </section>

        <aside className="ui-split-side pt-side">
          <Card className="pt-date-card">
            <div className="ui-eyebrow">Today's date</div>
            <div className="pt-date-hijri">{hijri}</div>
            <div className="pt-date-greg">{gregorian}</div>
          </Card>
          <Card className="pt-night">
            <div className="pt-night-head">
              <div className="ui-eyebrow">Day &amp; night</div>
              <span className="pt-night-len ui-tabular">Night {nightHours}</span>
            </div>
            <dl className="pt-night-list">
              {nightRows.map((r) => (
                <div key={r.key} className="pt-night-row">
                  <dt>
                    <span className="pt-night-label">{r.label}</span>
                    <span className="pt-night-note">{r.note}</span>
                  </dt>
                  <dd className="ui-tabular">{formatTime(r.time)}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <List className="pt-side-list">
            <ListRow
              icon={<IconSettings size={18} />}
              tone="neutral"
              title="Calculation method"
              subtitle={method.name}
              trailing={<IconForward size={16} />}
              onClick={() => setMethodOpen(true)}
            />
            <ListRow
              icon={<IconCompass size={18} />}
              tone="gold"
              title="Qibla direction"
              subtitle={`${Math.round(qibla)}° ${cardinalFor(qibla).short} · ${locationLabel}`}
              trailing={<IconForward size={16} />}
              onClick={() => onNavigate?.('qibla')}
            />
          </List>
        </aside>
      </div>

      <Sheet open={methodOpen} onClose={() => setMethodOpen(false)} title="Calculation method">
        <p className="pt-sheet-intro">Sets the sun angles used for Fajr and Isha.</p>
        <div className="pt-methods" role="radiogroup" aria-label="Calculation method">
          {CALC_METHODS.map((m, idx) => {
            const active = idx === calcMethodIdx;
            return (
              <button
                key={m.name}
                type="button"
                role="radio"
                aria-checked={active}
                className={cx('pt-method', active && 'active')}
                onClick={() => { onCalcMethodChange(idx); setMethodOpen(false); }}
              >
                <span className="pt-method-body">
                  <span className="pt-method-name">{m.name}</span>
                  <span className="pt-method-sub ui-tabular">Fajr {m.fajr}° · Isha {m.isha}°</span>
                </span>
                {active && <IconCheck size={18} />}
              </button>
            );
          })}
        </div>
      </Sheet>
    </Page>
  );
}
