import React, { useMemo } from 'react';
import { GUIDES } from '../data/guides/index.js';
import {
  IconForward, IconSalah, IconDrop, IconStar, IconCrescent, IconDuaHands, IconLantern, IconKaaba, IconTent,
} from './Icons';
import { Page, PageHeader, Section, IconBadge, Progress } from './ui';
import { safeGetItem, safeGetJSON } from '../utils/safeStorage';
import '../styles/pages/learn.css';

const GROUPS = [
  { title: 'Salah', subtitle: 'Purification and prayer, from wudu to Eid', ids: ['salah', 'wudu', 'witr', 'taraweeh', 'janazah', 'eid'] },
  { title: 'Pilgrimage', subtitle: 'The journeys to Makkah', ids: ['umrah', 'hajj'] },
];

const ICON_TONES = { emerald: 'accent', gold: 'gold', blue: 'sky', purple: 'accent', gray: 'neutral' };

// One fitting glyph per guide (keyed by guide id, so two guides never share one).
const GUIDE_ICONS = {
  salah: IconSalah,
  wudu: IconDrop,
  witr: IconStar,
  taraweeh: IconCrescent,
  janazah: IconDuaHands,
  eid: IconLantern,
  umrah: IconKaaba,
  hajj: IconTent,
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
  const GuideIcon = GUIDE_ICONS[guide.id] || IconSalah;
  let status = 'Open guide';
  if (done) status = 'Completed';
  else if (started) status = 'Continue';

  return (
    <button type="button" className="ln-card" onClick={() => onOpen(guide.id)}>
      <div className="ln-card-top">
        <IconBadge tone={ICON_TONES[guide.color] || 'accent'} size="lg">
          <GuideIcon size={22} aria-hidden="true" />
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

export default function LearnPage({ onOpenGuide }) {
  const progress = useMemo(readProgress, []);
  const byId = useMemo(() => Object.fromEntries(GUIDES.map((g) => [g.id, g])), []);

  return (
    <Page className="ln-page">
      <PageHeader
        eyebrow="Read"
        title="Learn"
        titleAr="عِلْم"
        subtitle={`${GUIDES.length} step-by-step guides to prayer, purification and pilgrimage. Read in any order; your place is remembered.`}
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
