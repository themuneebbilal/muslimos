import React from 'react';
import { Hero } from '../ui';
import { formatTime } from '../../utils/prayerCalc';
import { IconForward } from '../Icons';
import { SLOTS, formatCountdownParts } from './homeData';

/** The single emerald surface on the home screen: next prayer, countdown, day timeline. */
export default function PrayerHero({ times, next, countdown, schedule, onOpenSchedule }) {
  const nextSlot = SLOTS.find((s) => s.key === next.name);
  const { h, m, s } = formatCountdownParts(countdown);
  const pct = Math.round(schedule.progress * 100);
  const dayMin = Math.round((times.Maghrib - times.Sunrise) * 60);
  const dayLength = Number.isFinite(dayMin) ? `${Math.floor(dayMin / 60)}h ${dayMin % 60}m` : '--';
  const nextIdx = SLOTS.findIndex((sl) => sl.key === next.name);
  const after = nextIdx >= 0 ? SLOTS[(nextIdx + 1) % SLOTS.length] : null;
  const afterTomorrow = nextIdx === SLOTS.length - 1;
  // Times never split from their AM/PM on narrow screens.
  const t = (key) => formatTime(times[key]).replace(/ /g, '\u00a0');
  const facts = [
    {
      label: 'Now',
      value: `${schedule.fromLabel} window`,
      sub: schedule.currentIdx === -1 ? 'since last night' : `since ${t(schedule.fromLabel)}`,
    },
    after && {
      label: `After ${next.name}`,
      short: 'Then',
      value: after.label,
      sub: afterTomorrow ? `tomorrow, ${t(after.key)}` : `at ${t(after.key)}`,
    },
    { label: 'Daylight', value: dayLength, sub: `Sunset ${t('Maghrib')}` },
  ].filter(Boolean);

  return (
    <Hero className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero-body">
        <div className="home-hero-top">
          <div className="home-hero-copy">
            <div className="home-hero-eyebrow">Next prayer</div>
            <h2 className="home-hero-name" id="home-hero-title">
              {next.name}
              {nextSlot && <span className="home-hero-name-ar" lang="ar">{nextSlot.ar}</span>}
            </h2>
            <div className="home-hero-at">
              Begins at <strong className="ui-tabular">{next.label}</strong>
            </div>
          </div>

          <div className="home-hero-count" role="timer" aria-label={`${next.name} in ${h} hours ${m} minutes`}>
            <div className="home-hero-count-label">Time remaining</div>
            <div className="home-hero-count-value" aria-hidden="true">
              <span>{h}</span><i>:</i><span>{m}</span><i>:</i><span className="sec">{s}</span>
            </div>
          </div>
        </div>
      </div>

      <dl className="home-hero-facts">
        {facts.map((f) => (
          <div key={f.label} className="home-hero-fact">
            <dt>
              {f.short ? (
                <>
                  <span className="home-fact-long">{f.label}</span>
                  <span className="home-fact-short" aria-hidden="true">{f.short}</span>
                </>
              ) : f.label}
            </dt>
            <dd className="ui-tabular">
              <strong>{f.value}</strong>
              <span>{f.sub}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="home-hero-body">
        <div className="home-hero-window">
          <div className="home-hero-window-row">
            <span>{schedule.fromLabel} <span className="home-hero-arrow" aria-hidden="true">→</span> {next.name}</span>
            <span className="ui-tabular">{pct}% of window</span>
          </div>
          <div
            className="home-hero-track"
            role="progressbar"
            aria-label={`Time elapsed between ${schedule.fromLabel} and ${next.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          >
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>

        <ol className="home-timeline" aria-label="Today's prayer times">
          {schedule.slots.map((slot) => {
            const isNext = slot.key === next.name && next.time < 24;
            const state = isNext ? 'next' : slot.status;
            return (
              <li key={slot.key} className={`home-slot is-${state}${slot.prayer ? '' : ' is-marker'}`}>
                <span className="home-slot-name">{slot.label}</span>
                <span className="home-slot-time ui-tabular">{formatTime(times[slot.key])}</span>
                <span className="ui-sr-only">
                  {state === 'next' ? ' (next)' : state === 'current' ? ' (now)' : state === 'past' ? ' (passed)' : ''}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="home-hero-foot">
          <button type="button" className="home-hero-link" onClick={onOpenSchedule}>
            Full schedule <IconForward size={16} />
          </button>
        </div>
      </div>
    </Hero>
  );
}
