import React, { useMemo } from 'react';
import { GUIDES } from '../data/guides/index.js';
import { IconForward } from './Icons';
import { Page, PageHeader, Section, IconBadge, Progress } from './ui';
import { safeGetItem, safeGetJSON } from '../utils/safeStorage';
import '../styles/pages/learn.css';

const GROUPS = [
  { title: 'Salah', subtitle: 'Purification and prayer, from wudu to Eid', ids: ['salah', 'wudu', 'witr', 'taraweeh', 'janazah', 'eid'] },
  { title: 'Pilgrimage', subtitle: 'The journeys to Makkah', ids: ['umrah', 'hajj'] },
];

const ICON_TONES = { emerald: 'accent', gold: 'gold', blue: 'sky', purple: 'accent', gray: 'neutral' };

const svgProps = {
  width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
};

const GUIDE_ICONS = {
  prayer: (
    <svg {...svgProps}>
      <path d="M12 2c-1 4-5 5.5-5 10a5 5 0 0010 0c0-4.5-4-6-5-10z" />
      <path d="M10 15c0 1.1.9 2 2 2s2-.9 2-2" opacity={0.5} />
    </svg>
  ),
  water: (
    <svg {...svgProps}><path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z" /></svg>
  ),
  moon: (
    <svg {...svgProps}><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
  ),
  star: (
    <svg {...svgProps}><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" /></svg>
  ),
  hands: (
    <svg {...svgProps}>
      <path d="M7 20c0-4 1-6 3-8 1.5-1.5 2-3 2-5V4" />
      <path d="M17 20c0-4-1-6-3-8-1.5-1.5-2-3-2-5V4" />
      <path d="M5 20h14" />
    </svg>
  ),
  celebration: (
    <svg {...svgProps}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.91-1.01z" /></svg>
  ),
  kaaba: (
    <svg {...svgProps}>
      <rect x="4" y="6" width="16" height="14" rx="1" />
      <path d="M4 6l8-4 8 4" />
      <path d="M10 13h4v7h-4z" opacity={0.5} />
    </svg>
  ),
};

/** Reads per-guide reading progress written by GuideReader (mos_guide_progress). */
function readProgress() {
  const store = safeGetJSON('mos_guide_progress', {}) || {};
  const map = {};
  GUIDES.forEach((guide) => {
    const entry = store[guide.id];
    const visited = Array.isArray(entry?.visited) ? entry.visited.length : 0;
    const last = parseInt(safeGetItem(`mos_guide_${guide.id}_last_step`, '') || '', 10);
    map[guide.id] = {
      visited: Math.min(visited, guide.stepCount),
      last: Number.isFinite(last) ? last : null,
    };
  });
  return map;
}

function GuideCard({ guide, progress, onOpen }) {
  const { visited, last } = progress;
  const done = visited >= guide.stepCount;
  const started = visited > 0 || last !== null;
  let status = 'Open guide';
  if (done) status = 'Completed';
  else if (started) status = 'Continue';

  return (
    <button type="button" className="ln-card" onClick={() => onOpen(guide.id)}>
      <div className="ln-card-top">
        <IconBadge tone={ICON_TONES[guide.color] || 'accent'} size="lg">
          {GUIDE_ICONS[guide.icon] || GUIDE_ICONS.prayer}
        </IconBadge>
        <span className="ln-card-ar" lang="ar">{guide.titleAr}</span>
      </div>
      <div className="ln-card-title">{guide.title}</div>
      <p className="ln-card-desc">{guide.desc}</p>
      {started && (
        <Progress
          className="ln-card-progress"
          value={Math.max(visited, 1) / guide.stepCount}
          label={`${guide.title} reading progress`}
        />
      )}
      <div className="ln-card-foot">
        <span className="ln-card-meta ui-tabular">
          {started && !done
            ? `${Math.max(visited, 1)} of ${guide.stepCount} sections read`
            : `${guide.stepCount} sections`}
        </span>
        <span className={`ln-card-status${done ? ' done' : ''}`}>
          {status}
          <IconForward size={14} />
        </span>
      </div>
    </button>
  );
}

export default function LearnPage({ onOpenGuide, onBack }) {
  const progress = useMemo(readProgress, []);
  const byId = useMemo(() => Object.fromEntries(GUIDES.map((g) => [g.id, g])), []);

  return (
    <Page className="ln-page">
      <PageHeader
        eyebrow="Learn"
        title="Guides"
        titleAr="عِلْمٌ نَافِع"
        subtitle={`${GUIDES.length} step-by-step guides to prayer, purification and pilgrimage. Read in any order; your place is remembered.`}
        onBack={onBack}
      />

      {GROUPS.map((group) => (
        <Section key={group.title} title={group.title} subtitle={group.subtitle} className="ln-group">
          <div className="ln-grid">
            {group.ids.map((id) => byId[id] && (
              <GuideCard key={id} guide={byId[id]} progress={progress[id]} onOpen={onOpenGuide} />
            ))}
          </div>
        </Section>
      ))}
    </Page>
  );
}
