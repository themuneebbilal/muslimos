import { createPortal } from 'react-dom';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CALC_METHODS } from '../utils/prayerCalc';
import { clearHadithOfflineData, getOfflineStorageUsageBytes, subscribeHadithDownloads } from '../utils/hadithApi';
import { TAFSEER_EDITIONS, getDefaultTafseerForLang } from '../utils/tafseerApi';
import {
  clearKeys,
  exportPrefixedStorage,
  getStorageUsageBytes,
  importPrefixedStorage,
  safeGetItem,
  safeKeys,
  safeRemoveItem,
  safeSetItem,
} from '../utils/safeStorage';
import { Button, List, ListRow, Page, PageHeader, Segmented, Sheet, Toggle, cx } from './ui';
import {
  IconCheck,
  IconChevronDown,
  IconClock,
  IconDownload,
  IconFont,
  IconHeart,
  IconLearn,
  IconLibrary,
  IconMoon,
  IconPlay,
  IconPlus,
  IconQuran,
  IconRefresh,
  IconShield,
  IconSun,
  IconSunrise,
  IconTrash,
  IconVolume,
} from './Icons';
import pkg from '../../package.json';
import '../styles/pages/settings.css';

// Render sheets on <body> so no transformed ancestor can trap their fixed positioning.
function BodySheet(props) {
  return props.open ? createPortal(<Sheet {...props} />, document.body) : null;
}

const APP_VERSION = pkg.version || '1.0.0';

const GROUPS = [
  { id: 'st-prayer', label: 'Prayer' },
  { id: 'st-appearance', label: 'Appearance' },
  { id: 'st-reading', label: 'Reading & Audio' },
  { id: 'st-data', label: 'Data' },
  { id: 'st-danger', label: 'Danger zone' },
  { id: 'st-about', label: 'About' },
];

const TAFSEER_CHOICES = TAFSEER_EDITIONS.filter((item) => (
  ['en-tafisr-ibn-kathir', 'tafseer-ibn-e-kaseer-urdu', 'ar.jalalayn'].includes(item.id)
));

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'auto', label: 'Auto' },
];

const LANG_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'ur', label: 'Urdu' },
];

const SIZE_CONTROLS = [
  { key: 'mos_arabicSize', label: 'Arabic text', min: 1.2, max: 2.2 },
  { key: 'mos_transSize', label: 'Translation', min: 0.8, max: 1.4 },
];

const SIZE_NAMES = ['Small', 'Medium', 'Large', 'Extra large'];

/** Friendly name for a slider value: the range split into four even bands, plus pixels. */
function sizeLabel(value, min, max) {
  const t = (Number(value) - min) / (max - min);
  const name = SIZE_NAMES[Math.min(SIZE_NAMES.length - 1, Math.max(0, Math.floor(t * SIZE_NAMES.length)))];
  return `${name} · ${Math.round(Number(value) * 16)}px`;
}

/** Plain-language storage size: "Nothing stored yet", "120 KB", "3.4 MB". */
function formatSize(bytes) {
  if (!bytes) return 'Nothing stored yet';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Chevron() {
  return <span className="st-chevron" aria-hidden="true"><IconChevronDown size={16} /></span>;
}

/** Sheet holding a single-choice radio list. */
function ChoiceSheet({ open, onClose, title, options, value, onSelect }) {
  return (
    <BodySheet open={open} onClose={onClose} title={title}>
      <div className="st-choices" role="radiogroup" aria-label={title}>
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="radio"
              aria-checked={selected}
              className={cx('st-choice', selected && 'is-selected')}
              onClick={() => { onSelect(opt.value); onClose(); }}
            >
              <span className="st-choice-copy">
                <span className="st-choice-title">{opt.label}</span>
                {opt.hint && <span className="st-choice-hint">{opt.hint}</span>}
              </span>
              <span className="st-choice-mark" aria-hidden="true">{selected && <IconCheck size={14} />}</span>
            </button>
          );
        })}
      </div>
    </BodySheet>
  );
}

export default function SettingsPage({
  calcMethodIdx,
  onToggleCalcMethod,
  onCalcMethodChange,
  theme,
  onThemeChange,
  reciter,
  reciters,
  onReciterChange,
  ayahAutoplay,
  onAyahAutoplayChange,
  onOpenAbout,
}) {
  const [lang, setLang] = useState(() => safeGetItem('mos_lang', 'en'));
  const [tafseerEdition, setTafseerEdition] = useState(() => safeGetItem('mos_tafseer_edition', getDefaultTafseerForLang(safeGetItem('mos_lang', 'en'))));
  const [sizes, setSizes] = useState(() => ({
    mos_arabicSize: parseFloat(safeGetItem('mos_arabicSize', '1.5')) || 1.5,
    mos_transSize: parseFloat(safeGetItem('mos_transSize', '0.9')) || 0.9,
  }));
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => safeGetItem('mos_notifications', 'false') === 'true');
  const [offlineBytes, setOfflineBytes] = useState(0);
  const [localBytes, setLocalBytes] = useState(0);
  const [keyCount, setKeyCount] = useState(() => safeKeys('mos_').length);
  const [sheet, setSheet] = useState(null); // 'method' | 'reciter' | 'tafseer'
  const [confirm, setConfirm] = useState(null); // 'clear' | 'reset'
  const [busy, setBusy] = useState(false);
  const [importState, setImportState] = useState(null); // { ok, message }
  const [resetDone, setResetDone] = useState(false);
  const [activeGroup, setActiveGroup] = useState(GROUPS[0].id);
  const fileRef = useRef(null);

  const refreshUsage = useCallback(async () => {
    try {
      setOfflineBytes(await getOfflineStorageUsageBytes());
    } catch {
      setOfflineBytes(0);
    }
    setLocalBytes(getStorageUsageBytes('mos_'));
    setKeyCount(safeKeys('mos_').length);
  }, []);

  useEffect(() => {
    refreshUsage();
    return subscribeHadithDownloads(refreshUsage);
  }, [refreshUsage]);

  // Highlight the group in view in the desktop mini-nav.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((items) => {
      const visible = items.filter((i) => i.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActiveGroup(visible[0].target.id);
    }, { rootMargin: '-10% 0px -60% 0px' });
    GROUPS.forEach((g) => {
      const el = document.getElementById(g.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  function broadcastSettingsChange(detail = {}) {
    window.dispatchEvent(new CustomEvent('mos-settings-change', { detail }));
    window.dispatchEvent(new Event('storage'));
  }

  function updateLanguage(nextLang) {
    if (nextLang === lang) return;
    setLang(nextLang);
    safeSetItem('mos_lang', nextLang);
    const nextEdition = getDefaultTafseerForLang(nextLang);
    setTafseerEdition(nextEdition);
    safeSetItem('mos_tafseer_edition', nextEdition);
    broadcastSettingsChange({ lang: nextLang, tafseerEdition: nextEdition });
    window.dispatchEvent(new CustomEvent('mos:lang', { detail: { lang: nextLang } }));
  }

  function updateTafseer(id) {
    setTafseerEdition(id);
    safeSetItem('mos_tafseer_edition', id);
    broadcastSettingsChange({ tafseerEdition: id });
  }

  function updateSize(key, value) {
    setSizes((prev) => ({ ...prev, [key]: value }));
    safeSetItem(key, value);
    broadcastSettingsChange({ [key]: value });
  }

  function selectMethod(idx) {
    if (onCalcMethodChange) onCalcMethodChange(idx);
    else if (onToggleCalcMethod && idx !== calcMethodIdx) onToggleCalcMethod();
  }

  function toggleNotifications(next) {
    setNotificationsEnabled(next);
    safeSetItem('mos_notifications', String(next));
  }

  function handleExport() {
    const payload = exportPrefixedStorage('mos_');
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `muslimos-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleImportFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error('This file is not valid JSON. Choose a MuslimOS backup file.');
      }
      const count = data && typeof data === 'object' && !Array.isArray(data)
        ? Object.keys(data).filter((k) => k.startsWith('mos_')).length
        : 0;
      if (!count) throw new Error('No MuslimOS data was found in this file.');
      importPrefixedStorage(data, 'mos_');
      broadcastSettingsChange({ imported: true });
      refreshUsage();
      setImportState({ ok: true, message: `Restored ${count} item${count === 1 ? '' : 's'}. Reload to apply everything.` });
    } catch (error) {
      setImportState({ ok: false, message: error?.message || 'The backup could not be imported.' });
    }
  }

  async function runConfirmed() {
    setBusy(true);
    try {
      if (confirm === 'clear') {
        clearKeys(safeKeys('mos_'));
        await clearHadithOfflineData();
        broadcastSettingsChange({ cleared: true });
        window.location.reload();
        return;
      }
      if (confirm === 'reset') {
        ['mos_khatm', 'mos_lastRead', 'mos_streak'].forEach((key) => safeRemoveItem(key));
        broadcastSettingsChange({ progressReset: true });
        refreshUsage();
        setResetDone(true);
      }
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  function jumpTo(id) {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveGroup(id);
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const method = CALC_METHODS[calcMethodIdx] || CALC_METHODS[0];
  const reciterName = reciters?.find((r) => r.id === reciter)?.name || 'Default';
  const tafseerLabel = TAFSEER_EDITIONS.find((t) => t.id === tafseerEdition)?.label || 'Default';
  const totalBytes = localBytes + offlineBytes;

  return (
    <Page className="st-page">
      <PageHeader eyebrow="App" title="Settings" titleAr="الإعدادات" subtitle="Prayer, reading, audio and your data on this device." />

      <div className="st-layout">
        <nav className="st-nav" aria-label="Settings sections">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              className={cx('st-nav-link', activeGroup === g.id && 'is-active', g.id === 'st-danger' && 'is-danger')}
              aria-current={activeGroup === g.id ? 'true' : undefined}
              onClick={() => jumpTo(g.id)}
            >
              {g.label}
            </button>
          ))}
        </nav>

        <div className="st-content">
          <section className="st-group" id="st-prayer" aria-labelledby="st-prayer-h">
            <h2 className="st-group-title" id="st-prayer-h">Prayer</h2>
            <List>
              <ListRow
                icon={<IconSunrise size={18} />}
                tone="gold"
                title="Calculation method"
                subtitle={method.name}
                trailing={<Chevron />}
                onClick={() => setSheet('method')}
                aria-haspopup="dialog"
              />
              <ListRow
                icon={<IconClock size={18} />}
                title="Prayer reminders"
                subtitle={'A gentle nudge when each prayer time\u00A0begins'}
                trailing={<Toggle checked={notificationsEnabled} onChange={toggleNotifications} label="Prayer reminders" />}
              />
            </List>
          </section>

          <section className="st-group" id="st-appearance" aria-labelledby="st-appearance-h">
            <h2 className="st-group-title" id="st-appearance-h">Appearance</h2>
            <List>
              <ListRow
                icon={theme === 'dark' ? <IconMoon size={18} /> : <IconSun size={18} />}
                tone="gold"
                title="Theme"
                subtitle={theme === 'auto' ? 'Auto: dark from Isha until Fajr' : undefined}
                className="st-row-control"
                trailing={<Segmented size="sm" label="Theme" options={THEME_OPTIONS} value={theme} onChange={onThemeChange} />}
              />
            </List>
          </section>

          <section className="st-group" id="st-reading" aria-labelledby="st-reading-h">
            <h2 className="st-group-title" id="st-reading-h">Reading &amp; Audio</h2>
            <List>
              <ListRow
                icon={<IconLearn size={18} />}
                title="Translation language"
                subtitle="Used in the Quran reader and hadith"
                className="st-row-control"
                trailing={<Segmented size="sm" label="Translation language" options={LANG_OPTIONS} value={lang} onChange={updateLanguage} />}
              />
              <ListRow
                icon={<IconQuran size={18} />}
                title="Tafseer edition"
                subtitle={tafseerLabel}
                trailing={<Chevron />}
                onClick={() => setSheet('tafseer')}
                aria-haspopup="dialog"
              />
              <ListRow
                icon={<IconVolume size={18} />}
                tone="sky"
                title="Reciter"
                subtitle={reciterName}
                trailing={<Chevron />}
                onClick={() => setSheet('reciter')}
                aria-haspopup="dialog"
              />
              <ListRow
                icon={<IconPlay size={18} />}
                tone="sky"
                title="Ayah autoplay"
                subtitle="Continue to the next ayah after one finishes"
                trailing={<Toggle checked={!!ayahAutoplay} onChange={onAyahAutoplayChange} label="Ayah autoplay" />}
              />
              <ListRow
                icon={<IconFont size={18} />}
                tone="gold"
                title="Text size"
                subtitle="Quran reader"
                extra={(
                  <div className="st-sizes">
                    {SIZE_CONTROLS.map((ctl) => (
                      <label key={ctl.key} className="st-size">
                        <span className="st-size-head">
                          <span>{ctl.label}</span>
                          <span className="ui-tabular st-size-value">{sizeLabel(sizes[ctl.key], ctl.min, ctl.max)}</span>
                        </span>
                        <input
                          type="range"
                          className="ui-range"
                          min={ctl.min}
                          max={ctl.max}
                          step="0.1"
                          value={sizes[ctl.key]}
                          onChange={(e) => updateSize(ctl.key, Number(e.target.value))}
                        />
                      </label>
                    ))}
                    <div
                      className="st-preview"
                      aria-label="Preview"
                      style={{ '--st-ar-size': `${sizes.mos_arabicSize}rem`, '--st-tr-size': `${sizes.mos_transSize}rem` }}
                    >
                      <p className="st-preview-ar" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
                      <p className="st-preview-tr">In the name of Allah, the Entirely Merciful, the Especially Merciful.</p>
                    </div>
                  </div>
                )}
              />
            </List>
          </section>

          <section className="st-group" id="st-data" aria-labelledby="st-data-h">
            <h2 className="st-group-title" id="st-data-h">Data</h2>
            <List>
              <ListRow
                icon={<IconLibrary size={18} />}
                tone="neutral"
                title="Offline hadith"
                subtitle="Downloaded collections on this device"
                trailing={<span className="ui-tabular st-trail">{formatSize(offlineBytes)}</span>}
              />
              <ListRow
                icon={<IconShield size={18} />}
                tone="neutral"
                title="Local data"
                subtitle="Settings, bookmarks, journal and progress"
                trailing={<span className="ui-tabular st-trail">{formatSize(localBytes)}</span>}
              />
              <ListRow
                icon={<IconDownload size={18} />}
                title="Export my data"
                subtitle="Save a JSON backup of everything above"
                trailing={<Chevron />}
                onClick={handleExport}
              />
              <ListRow
                icon={<IconPlus size={18} />}
                title="Import data"
                subtitle="Restore from a MuslimOS backup file"
                trailing={<Chevron />}
                onClick={() => { setImportState(null); fileRef.current?.click(); }}
              />
            </List>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="ui-sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={handleImportFile}
            />
            {importState && (
              <div className={cx('st-notice', importState.ok ? 'is-ok' : 'is-error')} role={importState.ok ? 'status' : 'alert'}>
                <span>{importState.message}</span>
                {importState.ok && (
                  <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>Reload</Button>
                )}
              </div>
            )}
          </section>

          <section className="st-group" id="st-danger" aria-labelledby="st-danger-h">
            <h2 className="st-group-title is-danger" id="st-danger-h">Danger zone</h2>
            <List className="st-danger">
              <ListRow
                icon={<IconRefresh size={18} />}
                tone="rose"
                title="Reset reading progress"
                subtitle="Clears khatm, streak and last-read position"
                onClick={() => { setResetDone(false); setConfirm('reset'); }}
              />
              <ListRow
                icon={<IconTrash size={18} />}
                tone="rose"
                title="Clear all app data"
                subtitle="Removes every setting, bookmark, journal entry and offline download"
                trailing={<span className="ui-tabular st-trail">{keyCount ? formatSize(totalBytes) : 'Nothing stored yet'}</span>}
                onClick={() => { refreshUsage(); setConfirm('clear'); }}
              />
            </List>
            {resetDone && (
              <div className="st-notice is-ok" role="status"><span>Reading progress has been reset.</span></div>
            )}
          </section>

          <section className="st-group" id="st-about" aria-labelledby="st-about-h">
            <h2 className="st-group-title" id="st-about-h">About</h2>
            <List>
              <ListRow
                icon={<IconHeart size={18} />}
                title="About MuslimOS"
                subtitle="Free, no ads, open source"
                trailing={<><span className="ui-tabular st-trail">Version {APP_VERSION}</span><Chevron /></>}
                onClick={onOpenAbout}
              />
            </List>
          </section>
        </div>
      </div>

      <ChoiceSheet
        open={sheet === 'method'}
        onClose={() => setSheet(null)}
        title="Calculation method"
        value={calcMethodIdx}
        onSelect={selectMethod}
        options={CALC_METHODS.map((m, idx) => ({ value: idx, label: m.name, hint: `Fajr ${m.fajr}° · Isha ${m.isha}°` }))}
      />
      <ChoiceSheet
        open={sheet === 'reciter'}
        onClose={() => setSheet(null)}
        title="Reciter"
        value={reciter}
        onSelect={onReciterChange}
        options={(reciters || []).map((r) => ({ value: r.id, label: r.name }))}
      />
      <ChoiceSheet
        open={sheet === 'tafseer'}
        onClose={() => setSheet(null)}
        title="Tafseer edition"
        value={tafseerEdition}
        onSelect={updateTafseer}
        options={TAFSEER_CHOICES.map((t) => ({ value: t.id, label: t.label }))}
      />

      <BodySheet
        open={!!confirm}
        onClose={() => !busy && setConfirm(null)}
        title={confirm === 'clear' ? 'Clear all app data?' : 'Reset reading progress?'}
      >
        <p className="st-confirm-body">
          {confirm === 'clear'
            ? `This removes ${totalBytes ? `about ${formatSize(totalBytes)}` : 'everything'} from this device, including settings, bookmarks, journal entries and downloaded hadith. Export a backup first if you want to keep them.`
            : 'Your khatm progress, reading streak and last-read position will be cleared. Bookmarks and settings stay.'}
        </p>
        <div className="st-confirm-actions">
          <Button variant="secondary" onClick={() => setConfirm(null)} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={runConfirmed} disabled={busy}>
            {confirm === 'clear' ? 'Clear data' : 'Reset progress'}
          </Button>
        </div>
      </BodySheet>
    </Page>
  );
}
