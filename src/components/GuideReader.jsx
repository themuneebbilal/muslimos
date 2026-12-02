import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { GUIDES, loadGuide } from '../data/guides/index.js';
import GuideIllustration from './GuideIllustrations';
import { IconBack, IconForward, IconCheck, IconList } from './Icons';
import { Page, PageHeader, Card, Button, Segmented, Progress, Sheet, IconBadge } from './ui';
import { safeGetItem, safeSetItem, safeGetJSON, safeSetJSON } from '../utils/safeStorage';
import '../styles/pages/learn.css';

// Reading order used for "next guide" (matches the grouping on the Learn page).
const GUIDE_ORDER = ['salah', 'wudu', 'witr', 'taraweeh', 'janazah', 'eid', 'umrah', 'hajj'];
const PROGRESS_KEY = 'mos_guide_progress';

const MODE_OPTIONS = [
  { value: 'reference', label: 'Reference' },
  { value: 'guided', label: 'Guided' },
];

function readVisited(guideId) {
  const store = safeGetJSON(PROGRESS_KEY, {}) || {};
  const list = store[guideId]?.visited;
  return Array.isArray(list) ? list.filter((n) => Number.isInteger(n)) : [];
}

function writeVisited(guideId, visited) {
  const store = safeGetJSON(PROGRESS_KEY, {}) || {};
  store[guideId] = { visited, updated: Date.now() };
  safeSetJSON(PROGRESS_KEY, store);
}

function Lines({ text }) {
  const lines = text.split('\n');
  return lines.map((line, i) => (
    <React.Fragment key={i}>{line}{i < lines.length - 1 && <br />}</React.Fragment>
  ));
}

function TocList({ steps, step, visited, onSelect }) {
  return (
    <ol className="gd-toc-list">
      {steps.map((s, index) => {
        const isCurrent = index === step;
        const isDone = visited.includes(index) && !isCurrent;
        return (
          <li key={s.id}>
            <button
              type="button"
              className={`gd-toc-item${isCurrent ? ' current' : ''}${isDone ? ' done' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => onSelect(index)}
            >
              <span className="gd-toc-num ui-tabular" aria-hidden="true">
                {isDone ? <IconCheck size={12} /> : index + 1}
              </span>
              <span className="gd-toc-title">{s.title}</span>
              {isDone && <span className="ui-sr-only">(read)</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function GuideReaderInner({ guideId, onBack, onOpenGuide }) {
  const [guide, setGuide] = useState(null);
  const [error, setError] = useState(false);
  const [guidedMode, setGuidedMode] = useState(() => safeGetItem(`mos_guide_${guideId}_mode`, 'reference') === 'guided');
  const [step, setStep] = useState(() => {
    const saved = safeGetItem(`mos_guide_${guideId}_last_step`, null);
    return saved ? Math.max(0, parseInt(saved, 10) - 1) : 0;
  });
  const [visited, setVisited] = useState(() => readVisited(guideId));
  const [tocOpen, setTocOpen] = useState(false);
  const touchRef = useRef({ startX: 0, startY: 0 });
  const contentRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadGuide(guideId)
      .then((g) => { if (alive) setGuide(g); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [guideId]);

  // Clamp a stale saved step once the guide is known.
  useEffect(() => {
    if (guide && step > guide.steps.length - 1) setStep(guide.steps.length - 1);
  }, [guide, step]);

  useEffect(() => {
    if (!guide) return;
    safeSetItem(`mos_guide_${guideId}_last_step`, step + 1);
    if (guidedMode) safeSetItem(`mos_guide_${guideId}_guided_step`, step + 1);
    setVisited((prev) => {
      if (prev.includes(step) || step >= guide.steps.length) return prev;
      const next = [...prev, step].sort((a, b) => a - b);
      writeVisited(guideId, next);
      return next;
    });
  }, [step, guide, guideId, guidedMode]);

  useEffect(() => {
    safeSetItem(`mos_guide_${guideId}_mode`, guidedMode ? 'guided' : 'reference');
  }, [guideId, guidedMode]);

  useEffect(() => {
    if (!guide || !guidedMode) return;
    const saved = safeGetItem(`mos_guide_${guideId}_guided_step`, null);
    if (saved) setStep(Math.min(guide.steps.length - 1, Math.max(0, parseInt(saved, 10) - 1)));
  }, [guideId, guide, guidedMode]);

  const goTo = useCallback((index) => {
    setStep(index);
    setTocOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goNext = useCallback(() => {
    if (guide && step < guide.steps.length - 1) goTo(step + 1);
  }, [guide, step, goTo]);

  const goPrev = useCallback(() => {
    if (step > 0) goTo(step - 1);
  }, [step, goTo]);

  // Swipe support (touch) and arrow keys (desktop)
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return undefined;
    function onTouchStart(e) {
      touchRef.current.startX = e.touches[0].clientX;
      touchRef.current.startY = e.touches[0].clientY;
    }
    function onTouchEnd(e) {
      const dx = e.changedTouches[0].clientX - touchRef.current.startX;
      const dy = e.changedTouches[0].clientY - touchRef.current.startY;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) goNext();
        else goPrev();
      }
    }
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [goNext, goPrev, guide]);

  useEffect(() => {
    function onKey(e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  const nextGuide = useMemo(() => {
    const idx = GUIDE_ORDER.indexOf(guideId);
    const nextId = idx >= 0 ? GUIDE_ORDER[idx + 1] : null;
    return nextId ? GUIDES.find((g) => g.id === nextId) : null;
  }, [guideId]);

  const meta = GUIDES.find((g) => g.id === guideId);

  if (!guide) {
    return (
      <Page className="gd-page">
        <PageHeader eyebrow="Guide" title={meta?.title || 'Guide'} titleAr={meta?.titleAr} onBack={onBack} />
        {error ? (
          <Card className="gd-loading">This guide could not be loaded. Check your connection and try again.</Card>
        ) : (
          <div className="gd-loading-skel" aria-busy="true" aria-label="Loading guide">
            <div className="ui-skeleton gd-skel-title" />
            <div className="ui-skeleton gd-skel-art" />
            <div className="ui-skeleton gd-skel-line" />
          </div>
        )}
      </Page>
    );
  }

  const total = guide.steps.length;
  const current = guide.steps[Math.min(step, total - 1)];
  const isLast = step === total - 1;
  const readCount = visited.filter((n) => n < total).length;

  return (
    <Page className="gd-page">
      <PageHeader
        eyebrow={`Guide · ${total} sections`}
        title={guide.title}
        titleAr={guide.titleAr}
        onBack={onBack}
        actions={(
          <Segmented
            options={MODE_OPTIONS}
            value={guidedMode ? 'guided' : 'reference'}
            onChange={(v) => setGuidedMode(v === 'guided')}
            label="Reading mode"
            size="sm"
          />
        )}
      />

      <div className="gd-layout" ref={contentRef}>
        <aside className="gd-toc" aria-label="Sections">
          <div className="gd-toc-head">
            <span className="ui-eyebrow">Sections</span>
            <span className="gd-toc-count ui-tabular">{readCount}/{total} read</span>
          </div>
          <Progress value={readCount / total} label="Sections read" />
          <TocList steps={guide.steps} step={step} visited={visited} onSelect={goTo} />
        </aside>

        <article className="gd-content">
          <div className="gd-mobile-progress">
            <div className="gd-mobile-progress-row">
              <span className="gd-mobile-progress-label ui-tabular">
                Section {step + 1} of {total}
              </span>
              <Button size="sm" variant="ghost" onClick={() => setTocOpen(true)}>
                <IconList size={16} /> All sections
              </Button>
            </div>
            <Progress value={(step + 1) / total} label="Position in guide" />
          </div>

          <p className="gd-mode-note">
            {guidedMode
              ? 'Guided mode: a step-by-step walkthrough. Your step is remembered.'
              : 'Reference mode: jump to any section in any order.'}
          </p>

          <Card padding="lg" className="gd-step" as="section" aria-labelledby="gd-step-title">
            <div className={`gd-step-head${current.illustration ? ' has-art' : ''}`}>
              {current.illustration && (
                <div className="gd-art">
                  <GuideIllustration type={current.illustration} size={132} />
                </div>
              )}
              <div className="gd-step-heading">
                <div className="gd-step-kicker ui-tabular">
                  {guidedMode ? 'Step' : 'Section'} {step + 1} of {total}
                </div>
                <h2 id="gd-step-title" className="gd-step-title">{current.title}</h2>
                {current.titleAr && <div className="gd-step-ar" lang="ar">{current.titleAr}</div>}
              </div>
            </div>

            <div className="gd-body">{current.body}</div>

            {current.arabic && (
              <div className="gd-dua">
                <div className="gd-dua-ar" lang="ar" dir="rtl"><Lines text={current.arabic} /></div>
                {current.transliteration && (
                  <div className="gd-dua-translit"><Lines text={current.transliteration} /></div>
                )}
                {current.translation && (
                  <div className="gd-dua-trans"><Lines text={current.translation} /></div>
                )}
              </div>
            )}

            {current.tip && (
              <div className="gd-tip">
                <strong className="gd-tip-label">Tip</strong>
                <div>{current.tip}</div>
              </div>
            )}

            {current.note && <div className="gd-note">{current.note}</div>}
          </Card>

          <nav className="gd-nav" aria-label="Section navigation">
            <Button onClick={goPrev} disabled={step === 0} className="gd-nav-prev">
              <IconBack size={16} /> Previous
            </Button>
            <span className="gd-nav-pos ui-tabular" aria-hidden="true">{step + 1} / {total}</span>
            {isLast ? (
              <Button variant="primary" onClick={onBack} className="gd-nav-next">
                {guidedMode ? 'Finish' : 'All guides'}
              </Button>
            ) : (
              <Button variant="primary" onClick={goNext} className="gd-nav-next">
                Next <IconForward size={16} />
              </Button>
            )}
          </nav>

          {isLast && (
            <div className="gd-finish">
              <div className="gd-finish-title">You have reached the end of this guide.</div>
              {nextGuide && onOpenGuide ? (
                <Card onClick={() => onOpenGuide(nextGuide.id)} className="gd-next-guide">
                  <IconBadge tone="gold"><IconForward size={18} /></IconBadge>
                  <span className="gd-next-copy">
                    <span className="ui-eyebrow">Next guide</span>
                    <span className="gd-next-title">{nextGuide.title}</span>
                    <span className="gd-next-desc">{nextGuide.desc}</span>
                  </span>
                  <span className="gd-next-ar" lang="ar">{nextGuide.titleAr}</span>
                </Card>
              ) : (
                <Button onClick={onBack}>Back to all guides</Button>
              )}
            </div>
          )}
        </article>
      </div>

      <Sheet open={tocOpen} onClose={() => setTocOpen(false)} title="Sections">
        <TocList steps={guide.steps} step={step} visited={visited} onSelect={goTo} />
      </Sheet>
    </Page>
  );
}

export default function GuideReader(props) {
  // Keyed so that opening another guide (e.g. "Next guide") resets all state.
  return <GuideReaderInner key={props.guideId} {...props} />;
}
