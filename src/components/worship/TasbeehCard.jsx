import React from 'react';
import { Card, Chip, Button, Segmented } from '../ui';
import { IconRefresh } from '../Icons';
import { TASBEEH_MODES, TARGET_OPTIONS } from './worshipData';

const R = 46;
const CIRC = 2 * Math.PI * R;

/** Tasbeeh counter: the whole ring is one big button. */
export default function TasbeehCard({ mode, onModeChange, count, target, onTargetChange, onCount, onReset }) {
  const active = TASBEEH_MODES.find((item) => item.id === mode) || TASBEEH_MODES[0];
  const progress = Math.min(1, count / target);
  const complete = count >= target;

  return (
    <Card padding="lg" className="wr-tasbeeh">
      <div className="wr-tasbeeh-head">
        <h2 className="ui-section-title">Tasbeeh</h2>
        <span className="wr-tasbeeh-label">{active.label}</span>
      </div>

      <button
        type="button"
        className={`wr-ring${complete ? ' is-complete' : ''}`}
        onClick={onCount}
        aria-label={`Count ${active.label}. ${count} of ${target}.`}
      >
        <svg className="wr-ring-svg" viewBox="0 0 100 100" aria-hidden="true">
          <circle className="wr-ring-track" cx="50" cy="50" r={R} />
          <circle
            className="wr-ring-fill"
            cx="50"
            cy="50"
            r={R}
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC * (1 - progress)}
          />
        </svg>
        <span className="wr-ring-inner">
          <span className="wr-ring-ar" lang="ar">{active.arabic}</span>
          <span className="wr-ring-count ui-tabular" aria-live="polite">{count}</span>
          <span className="wr-ring-of ui-tabular">{complete ? 'Target reached' : `of ${target}`}</span>
        </span>
      </button>
      <p className="wr-ring-hint">Tap the circle to count<span className="wr-ring-hint-keys">, or press Space or Enter</span></p>

      <div className="wr-tasbeeh-modes" role="group" aria-label="Dhikr">
        {TASBEEH_MODES.map((item) => (
          <Chip key={item.id} size="sm" active={item.id === mode} onClick={() => onModeChange(item.id)}>
            {item.label}
          </Chip>
        ))}
      </div>

      <div className="wr-tasbeeh-controls">
        <div className="wr-target">
          <span className="wr-target-label" id="wr-target-label">Target</span>
          <Segmented
            size="sm"
            label="Target"
            value={target}
            onChange={onTargetChange}
            options={TARGET_OPTIONS.map((value) => ({ value, label: String(value) }))}
          />
        </div>
        <Button variant="ghost" size="sm" onClick={onReset} disabled={count === 0} aria-label={`Reset ${active.label} count`}>
          <IconRefresh size={14} /> Reset
        </Button>
      </div>
    </Card>
  );
}
