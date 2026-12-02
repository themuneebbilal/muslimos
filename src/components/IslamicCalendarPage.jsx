import React, { useMemo, useState } from 'react';
import { getHijriDateParts } from '../utils/prayerCalc';
import { HIJRI_MONTHS, ISLAMIC_EVENTS } from '../data/islamicCalendar';
import { IconBack, IconForward, IconCrescent } from './Icons';
import { Page, PageHeader, Card, IconButton, Button, Pill } from './ui';
import '../styles/pages/calendar.css';

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_MS = 86400000;

// All date arithmetic runs on local noon so DST shifts never move a day.
function atNoon(date) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  return d;
}
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return atNoon(d);
}
function dayDiff(a, b) {
  return Math.round((atNoon(b) - atNoon(a)) / DAY_MS);
}

/** Gregorian date of the 1st of the Hijri month that contains `date`. */
function firstOfHijriMonth(location, date) {
  const parts = getHijriDateParts(location, date);
  return addDays(date, -(parts.day - 1));
}

/**
 * Real shape of a Hijri month, found by converting Gregorian days:
 * the Gregorian date of day 1, its length (29/30) and its Hijri month/year.
 */
function getHijriMonth(location, first) {
  const parts = getHijriDateParts(location, first);
  const nextFirst = firstOfHijriMonth(location, addDays(first, 31));
  return {
    first,
    nextFirst,
    length: dayDiff(first, nextFirst),
    month: parts.month,
    year: parts.year,
  };
}

function shiftMonth(location, first, offset) {
  let cursor = first;
  for (let i = 0; i < Math.abs(offset); i += 1) {
    cursor = offset > 0
      ? firstOfHijriMonth(location, addDays(cursor, 31))
      : firstOfHijriMonth(location, addDays(cursor, -1));
  }
  return cursor;
}

const fmtShort = (d) => d.toLocaleDateString([], { day: 'numeric', month: 'short' });
const fmtMonth = (d) => d.toLocaleDateString([], { month: 'short', year: 'numeric' });
const fmtWeekday = (d) => d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// Keep hyphenated names ("Laylat al-Raghaib", "mid-Sha'ban") from breaking at the hyphen.
const NB = (text) => String(text).replace(/-/g, '\u2011');
// Keep a date phrase on one line ("Dec 2, 2026" never splits).
const keep = (text) => String(text).replace(/ /g, '\u00a0');

function daysUntilLabel(n) {
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  return `In ${n} days`;
}

const UPCOMING_LIMIT = 12;
const UPCOMING_SHOWN = 4;

export default function IslamicCalendarPage({ location }) {
  const today = useMemo(() => atNoon(new Date()), []);
  const todayHijri = useMemo(() => getHijriDateParts(location, today), [location, today]);
  const currentFirst = useMemo(() => firstOfHijriMonth(location, today), [location, today]);
  const [offset, setOffset] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const view = useMemo(
    () => getHijriMonth(location, shiftMonth(location, currentFirst, offset)),
    [location, currentFirst, offset]
  );

  const monthEvents = useMemo(
    () => ISLAMIC_EVENTS.filter((e) => e.month === view.month && e.day <= view.length),
    [view]
  );

  const cells = useMemo(() => {
    const lead = (view.first.getDay() + 6) % 7; // Monday-first grid
    const list = [];
    for (let i = 0; i < lead; i += 1) list.push(null);
    for (let day = 1; day <= view.length; day += 1) {
      const greg = addDays(view.first, day - 1);
      list.push({
        day,
        greg,
        isToday: dayDiff(greg, today) === 0,
        isFriday: greg.getDay() === 5,
        events: monthEvents.filter((e) => e.day === day),
      });
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [view, monthEvents, today]);

  // Upcoming events with real dates: walk the next 13 Hijri months.
  const upcoming = useMemo(() => {
    const out = [];
    let first = currentFirst;
    for (let i = 0; i < 13 && out.length < UPCOMING_LIMIT; i += 1) {
      const m = getHijriMonth(location, first);
      ISLAMIC_EVENTS
        .filter((e) => e.month === m.month && e.day <= m.length)
        .sort((a, b) => a.day - b.day)
        .forEach((e) => {
          const date = addDays(m.first, e.day - 1);
          const until = dayDiff(today, date);
          if (until >= 0 && out.length < UPCOMING_LIMIT) out.push({ ...e, date, until, year: m.year });
        });
      first = m.nextFirst;
    }
    return out;
  }, [location, currentFirst, today]);

  const hasToday = cells.some((c) => c && c.isToday);
  // Next sacred day after the viewed month (for months with none).
  const nextAfterView = useMemo(() => {
    let first = view.nextFirst;
    for (let i = 0; i < 12; i += 1) {
      const m = getHijriMonth(location, first);
      const e = ISLAMIC_EVENTS.filter((x) => x.month === m.month && x.day <= m.length).sort((a, b) => a.day - b.day)[0];
      if (e) return { ...e, date: addDays(m.first, e.day - 1) };
      first = m.nextFirst;
    }
    return null;
  }, [location, view]);

  const todayEvent = upcoming.find((e) => e.until === 0) || null;
  const last = addDays(view.nextFirst, -1);
  const gregRange = view.first.getMonth() === last.getMonth()
    ? fmtMonth(view.first)
    : `${view.first.toLocaleDateString([], { month: 'short' })} – ${fmtMonth(last)}`;

  return (
    <Page className="cal-page">
      <PageHeader
        eyebrow="Practice"
        title="Islamic Calendar"
        titleAr="التَّقْوِيم الهِجْرِي"
        subtitle={`Today is ${keep(`${todayHijri.day} ${HIJRI_MONTHS[todayHijri.month - 1]} ${todayHijri.year} AH`)} · ${keep(fmtWeekday(today))}`}
      />

      {todayEvent && (
        <Card tone="gold" className="cal-today-event">
          <span className="cal-today-icon" aria-hidden="true"><IconCrescent size={18} /></span>
          <span className="cal-today-copy">
            <strong>{NB(todayEvent.name)}</strong> is today
            <span className="cal-today-ar" lang="ar">{todayEvent.nameAr}</span>
          </span>
        </Card>
      )}

      <div className={`cal-layout${showAll ? ' expanded' : ''}`}>
        <Card className="cal-month" padding="lg">
          <div className="cal-month-head">
            <IconButton label="Previous month" variant="ghost" onClick={() => setOffset((o) => o - 1)}>
              <IconBack size={18} />
            </IconButton>
            <div className="cal-month-title" aria-live="polite">
              <h2>{HIJRI_MONTHS[view.month - 1]} <span className="ui-tabular">{view.year}</span></h2>
              <div className="cal-month-sub ui-tabular">{gregRange} · {view.length} days</div>
            </div>
            <IconButton label="Next month" variant="ghost" onClick={() => setOffset((o) => o + 1)}>
              <IconForward size={18} />
            </IconButton>
          </div>

          <div className="cal-grid" role="grid" aria-label={`${HIJRI_MONTHS[view.month - 1]} ${view.year}`}>
            {WEEK_LABELS.map((d) => (
              <div key={d} className={`cal-weekday${d === 'Fri' ? ' fri' : ''}`} role="columnheader">{d}</div>
            ))}
            {cells.map((cell, i) => (cell ? (
              <div
                key={`d${cell.day}`}
                role="gridcell"
                aria-current={cell.isToday ? 'date' : undefined}
                aria-label={`${cell.day} ${HIJRI_MONTHS[view.month - 1]}, ${fmtShort(cell.greg)}${cell.events.length ? `, ${cell.events.map((e) => e.name).join(', ')}` : ''}`}
                title={cell.events.map((e) => e.name).join(', ') || undefined}
                className={`cal-cell${cell.isToday ? ' today' : ''}${cell.events.length ? ' event' : ''}${cell.isFriday ? ' fri' : ''}`}
              >
                <span className="cal-cell-hijri ui-tabular">{cell.day}</span>
                <span className="cal-cell-greg ui-tabular">
                  {cell.greg.getDate() === 1 || cell.day === 1 ? fmtShort(cell.greg) : cell.greg.getDate()}
                </span>
                {cell.events.length > 0 && <span className="cal-dot" aria-hidden="true" />}
              </div>
            ) : (
              <div key={`e${i}`} className="cal-cell empty" aria-hidden="true" />
            )))}
          </div>

          <div className="cal-legend">
            {hasToday && <span><i className="cal-key today" aria-hidden="true" /> Today</span>}
            {monthEvents.length > 0 && <span><i className="cal-key event" aria-hidden="true" /> Sacred day</span>}
            <span><i className="cal-key fri" aria-hidden="true" /> Friday</span>
            <span className="cal-legend-note">Large: Hijri day · small: Gregorian date</span>
          </div>

          {monthEvents.length === 0 && nextAfterView && (
            <p className="cal-month-none">
              No sacred days this month. Next: <strong>{NB(nextAfterView.name)}</strong>
              {' '}on {nextAfterView.day} {HIJRI_MONTHS[nextAfterView.month - 1]}
              <span className="ui-tabular"> ({fmtShort(nextAfterView.date)})</span>.
            </p>
          )}

          {monthEvents.length > 0 && (
            <ul className="cal-month-events">
              {monthEvents.map((e) => (
                <li key={`${e.month}-${e.day}`}>
                  <span className="cal-month-event-day ui-tabular">{e.day}</span>
                  <span className="cal-month-event-name">{NB(e.name)}</span>
                  <span className="cal-month-event-greg ui-tabular">{fmtShort(addDays(view.first, e.day - 1))}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="cal-disclaimer cal-month-foot">
            Dates are calculated and can differ by a day from local moon sighting.
          </p>

          {offset !== 0 && (
            <div className="cal-back-today">
              <Button size="sm" variant="ghost" onClick={() => setOffset(0)}>Back to this month</Button>
            </div>
          )}
        </Card>

        <section className="cal-upcoming" aria-labelledby="cal-up-title">
          <Card flush className="cal-up-card">
            <div className="cal-up-head">
              <h2 id="cal-up-title">Upcoming</h2>
              <p>Sacred days in the coming year</p>
            </div>
          <ol className="cal-up-list">
            {(showAll ? upcoming : upcoming.slice(0, UPCOMING_SHOWN)).map((e) => (
              <li key={`${e.year}-${e.month}-${e.day}`} className={`cal-up${e.until === 0 ? ' now' : ''}`}>
                <div className="cal-up-date">
                  <span className="cal-up-day ui-tabular">{e.day}</span>
                  <span className="cal-up-mon">{HIJRI_MONTHS[e.month - 1]}</span>
                </div>
                <div className="cal-up-body">
                  <div className="cal-up-top">
                    <span className="cal-up-name">{NB(e.name)}</span>
                    <Pill tone={e.until <= 7 ? 'gold' : 'neutral'}>{daysUntilLabel(e.until)}</Pill>
                  </div>
                  <div className="cal-up-ar" lang="ar">{e.nameAr}</div>
                  <div className="cal-up-desc">{NB(e.desc)}</div>
                  <div className="cal-up-greg ui-tabular">{fmtWeekday(e.date)}</div>
                </div>
              </li>
            ))}
          </ol>
          {upcoming.length > UPCOMING_SHOWN && (
            <div className="cal-up-more">
              <Button size="sm" variant="ghost" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
                {showAll ? 'Show fewer' : `Show ${upcoming.length - UPCOMING_SHOWN} more`}
              </Button>
            </div>
          )}
          </Card>
        </section>
      </div>
    </Page>
  );
}
