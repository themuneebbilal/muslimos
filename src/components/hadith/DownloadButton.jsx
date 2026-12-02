// Single offline-download control for a collection card: a button when an
// action is possible, otherwise a status mark (queued, progress ring, done).
import React from 'react';
import { IconCheck, IconClock, IconDownload, IconRefresh } from '../Icons';

const R = 17;
const C = 2 * Math.PI * R;

export default function DownloadButton({ name, status, pct = 0, onDownload }) {
  if (status === 'downloaded') {
    return (
      <span className="hd-dl is-done" role="img" aria-label={`${name} is available offline`} title="Available offline">
        <IconCheck size={16} />
      </span>
    );
  }

  if (status === 'downloading') {
    return (
      <span
        className="hd-dl is-busy"
        role="progressbar"
        aria-label={`Downloading ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        title={`Downloading ${pct}%`}
      >
        <svg className="hd-dl-ring" viewBox="0 0 40 40" aria-hidden="true">
          <circle className="hd-dl-track" cx="20" cy="20" r={R} />
          <circle
            className="hd-dl-value"
            cx="20"
            cy="20"
            r={R}
            strokeDasharray={C}
            strokeDashoffset={C * (1 - Math.max(0.04, pct / 100))}
          />
        </svg>
        <span className="hd-dl-pct ui-tabular">{pct}</span>
      </span>
    );
  }

  if (status === 'queued' || status === 'queued_resume') {
    return (
      <span className="hd-dl is-queued" role="img" aria-label={`${name} is queued for download`} title="Queued for download">
        <IconClock size={16} />
      </span>
    );
  }

  const isRetry = status === 'error';
  const label = isRetry
    ? `Retry download of ${name}`
    : status === 'partial' || status === 'included'
      ? `Download the full ${name} for offline use`
      : `Download ${name} for offline use`;

  return (
    <button
      type="button"
      className={`hd-dl${isRetry ? ' is-retry' : ''}`}
      aria-label={label}
      title={label}
      onClick={onDownload}
    >
      {isRetry ? <IconRefresh size={16} /> : <IconDownload size={16} />}
    </button>
  );
}
