import React, { useEffect, useMemo, useState } from 'react';
import { Page, PageHeader } from './ui';
import { safeGetJSON, safeSetJSON, safeGetItem, safeSetItem } from '../utils/safeStorage';
import TasbeehCard from './worship/TasbeehCard';
import DailyChecklist from './worship/DailyChecklist';
import AdhkarPanel from './worship/AdhkarPanel';
import DuasPanel from './worship/DuasPanel';
import {
  TASBEEH_MODES, TARGET_OPTIONS, CHECKLIST_ITEMS, ADHKAR_SECTIONS,
  getWorshipPeriod, getWorshipDayKey, getIslamicMonth, getSuggestedDuas,
} from './worship/worshipData';
import '../styles/pages/worship.css';


function vibrate(pattern) {
  try { navigator.vibrate?.(pattern); } catch { /* not supported */ }
}

export default function Worship({ onOpenQuranRef }) {
  const period = useMemo(() => getWorshipPeriod(), []);

  // Tasbeeh
  const [mode, setMode] = useState(() => {
    const saved = safeGetItem('mos_tasbeeh_mode', null);
    return TASBEEH_MODES.some((m) => m.id === saved) ? saved : 'subhanallah';
  });
  const [tasbeehCounts, setTasbeehCounts] = useState(() => safeGetJSON('mos_tasbeeh_counts_v2', {}) || {});
  const [tasbeehTargets, setTasbeehTargets] = useState(() => safeGetJSON('mos_tasbeeh_targets_v1', {}) || {});

  // Adhkar and duas
  const [adhkarSection, setAdhkarSection] = useState(period);
  const [adhkarCounts, setAdhkarCounts] = useState(() => safeGetJSON('mos_adhkar_counts_v2', {}) || {});
  const [lang, setLang] = useState(() => (safeGetItem('mos_worship_lang', 'en') === 'ur' ? 'ur' : 'en'));
  const [favoriteDuas, setFavoriteDuas] = useState(() => {
    const saved = safeGetJSON('mos_dua_favorites', []);
    return Array.isArray(saved) ? saved : [];
  });
  const [category, setCategory] = useState({ id: null, focus: null });

  // Daily checklist (resets each worship day)
  const worshipDayKey = getWorshipDayKey();
  const isRamadan = getIslamicMonth() === 9;
  const checklistItems = useMemo(() => CHECKLIST_ITEMS.filter((item) => isRamadan || item.id !== 'taraweeh'), [isRamadan]);
  const [checklistState, setChecklistState] = useState(() => {
    const saved = safeGetJSON('mos_daily_checklist_v2', null);
    if (saved?.dayKey === worshipDayKey) return saved;
    return { dayKey: worshipDayKey, items: {} };
  });

  useEffect(() => { safeSetJSON('mos_tasbeeh_counts_v2', tasbeehCounts); }, [tasbeehCounts]);
  useEffect(() => { safeSetJSON('mos_tasbeeh_targets_v1', tasbeehTargets); }, [tasbeehTargets]);
  useEffect(() => { safeSetItem('mos_tasbeeh_mode', mode); }, [mode]);
  useEffect(() => { safeSetJSON('mos_adhkar_counts_v2', adhkarCounts); }, [adhkarCounts]);
  useEffect(() => { safeSetItem('mos_worship_lang', lang); }, [lang]);
  useEffect(() => { safeSetJSON('mos_dua_favorites', favoriteDuas); }, [favoriteDuas]);
  useEffect(() => {
    if (checklistState.dayKey !== worshipDayKey) {
      setChecklistState({ dayKey: worshipDayKey, items: {} });
      return;
    }
    safeSetJSON('mos_daily_checklist_v2', checklistState);
  }, [checklistState, worshipDayKey]);

  const activeMode = TASBEEH_MODES.find((item) => item.id === mode) || TASBEEH_MODES[0];
  const savedTarget = Number(tasbeehTargets[mode]);
  const target = TARGET_OPTIONS.includes(savedTarget) ? savedTarget : activeMode.target;
  const tasbeehCount = tasbeehCounts[mode] || 0;
  const suggestedDuas = useMemo(
    () => getSuggestedDuas(period, ADHKAR_SECTIONS[adhkarSection]?.items || []),
    [period, adhkarSection],
  );

  function incrementTasbeeh() {
    setTasbeehCounts((current) => ({ ...current, [mode]: (current[mode] || 0) + 1 }));
    vibrate(tasbeehCount + 1 === target ? [40, 60, 40] : 10);
  }

  function countDhikr(item) {
    const next = Math.min((adhkarCounts[item.id] || 0) + 1, item.c);
    setAdhkarCounts((current) => ({ ...current, [item.id]: Math.min((current[item.id] || 0) + 1, item.c) }));
    vibrate(next === item.c ? [30, 50, 30] : 8);
  }

  function resetAdhkarSection() {
    const ids = (ADHKAR_SECTIONS[adhkarSection]?.items || []).map((item) => item.id);
    setAdhkarCounts((current) => {
      const next = { ...current };
      ids.forEach((id) => { delete next[id]; });
      return next;
    });
  }

  function toggleFavoriteDua(id) {
    setFavoriteDuas((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  return (
    <Page className="wr-page">
      <PageHeader
        eyebrow="Practice"
        title="Worship"
        titleAr="عبادات"
        subtitle={'Tasbeeh, daily adhkar and duas for every\u00A0occasion.'}
      />

      <div className="wr-layout">
        <aside className="wr-side" aria-label="Tasbeeh and daily checklist">
          <TasbeehCard
            mode={mode}
            onModeChange={setMode}
            count={tasbeehCount}
            target={target}
            onTargetChange={(value) => setTasbeehTargets((current) => ({ ...current, [mode]: value }))}
            onCount={incrementTasbeeh}
            onReset={() => setTasbeehCounts((current) => ({ ...current, [mode]: 0 }))}
          />
          <DailyChecklist
            items={checklistItems}
            checked={checklistState.items}
            onToggle={(id) => setChecklistState((current) => ({ ...current, items: { ...current.items, [id]: !current.items[id] } }))}
          />
        </aside>

        <div className="wr-main">
          <AdhkarPanel
            sectionId={adhkarSection}
            onSectionChange={setAdhkarSection}
            lang={lang}
            onLangChange={setLang}
            counts={adhkarCounts}
            onCount={countDhikr}
            onResetSection={resetAdhkarSection}
            onOpenQuranRef={onOpenQuranRef}
          />
        </div>

        <div className="wr-duas">
          <DuasPanel
            lang={lang}
            suggested={suggestedDuas}
            favorites={favoriteDuas}
            onToggleFavorite={toggleFavoriteDua}
            categoryId={category.id}
            focusDuaId={category.focus}
            onCategoryChange={(id, focus = null) => setCategory({ id, focus })}
            onOpenQuranRef={onOpenQuranRef}
          />
        </div>
      </div>
    </Page>
  );
}
