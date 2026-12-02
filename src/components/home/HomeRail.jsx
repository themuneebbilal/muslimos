import React from 'react';
import { Card, Pill, Progress } from '../ui';
import { formatTime } from '../../utils/prayerCalc';
import { IconCheck, IconForward } from '../Icons';
import { FARD, cardinal } from './homeData';

/** Compact Qibla card: bearing dial that links to the full compass. */
export function QiblaCard({ bearing, distanceKm, onOpen }) {
  return (
    <Card className="home-qibla" onClick={onOpen} aria-label={`Qibla ${bearing} degrees from north. Open compass`}>
      <div className="home-qibla-dial" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="46" className="home-dial-ring" />
          {Array.from({ length: 24 }, (_, i) => (
            <line
              key={i}
              x1="50" y1="7" x2="50" y2={i % 6 === 0 ? 14 : 11}
              className={i % 6 === 0 ? 'home-dial-tick major' : 'home-dial-tick'}
              transform={`rotate(${i * 15} 50 50)`}
            />
          ))}
          <text x="50" y="25" className="home-dial-n">N</text>
          <g transform={`rotate(${bearing} 50 50)`}>
            <path d="M50 16 L56 50 L50 56 L44 50 Z" className="home-dial-needle" />
            <rect x="45.5" y="10" width="9" height="9" rx="1.5" className="home-dial-kaaba" />
          </g>
          <circle cx="50" cy="50" r="3.2" className="home-dial-hub" />
        </svg>
      </div>
      <div className="home-qibla-copy">
        <div className="home-card-eyebrow">Qibla</div>
        <div className="home-qibla-deg ui-tabular">
          {bearing}°<span>{cardinal(bearing)}</span>
        </div>
        <div className="home-qibla-sub ui-tabular">
          from true north · {distanceKm.toLocaleString()} km to Makkah
        </div>
        <span className="home-card-link">Open compass <IconForward size={14} /></span>
      </div>
    </Card>
  );
}

/** Tap-to-mark list of today's five prayers. Future prayers can't be ticked yet. */
export function TodayChecklist({ times, schedule, done, onToggle }) {
  const count = done.length;
  return (
    <Card className="home-today">
      <div className="home-today-head">
        <div>
          <h2 className="home-card-title">Today's prayers</h2>
          <div className="home-card-sub">Tap each one once you've prayed it</div>
        </div>
        <Pill tone={count === 5 ? 'accent' : 'gold'}>
          <span className="ui-tabular">{count}/5</span>
        </Pill>
      </div>
      <Progress value={count / 5} label="Prayers completed today" className="home-today-bar" />
      <ul className="home-today-list">
        {FARD.map((p) => {
          const slot = schedule.slots.find((sl) => sl.key === p.key);
          const started = slot && slot.status !== 'upcoming';
          const checked = done.includes(p.key);
          return (
            <li key={p.key}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                disabled={!started && !checked}
                className={`home-check${checked ? ' is-done' : ''}`}
                onClick={() => onToggle(p.key)}
              >
                <span className="home-check-box" aria-hidden="true">
                  {checked && <IconCheck size={14} />}
                </span>
                <span className="home-check-name">{p.label}</span>
                <span className="home-check-time ui-tabular">
                  {started || checked ? formatTime(times[p.key]) : `at ${formatTime(times[p.key])}`}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
