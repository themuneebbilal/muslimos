import React from 'react';
import { Segmented, Sheet, Toggle } from '../ui';
import { TAFSEER_EDITIONS } from '../../utils/tafseerApi';

const SPEEDS = [0.75, 1, 1.25].map((v) => ({ value: v, label: `${v}×` }));
const LANGS = [
  { value: 'en', label: 'English' },
  { value: 'ur', label: <span lang="ur" className="qr-ur-label">اردو</span> },
];

function Row({ label, hint, children }) {
  return (
    <div className="qr-set-row">
      <div className="qr-set-label">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </div>
      {children}
    </div>
  );
}

/** Reading settings sheet: sizes, translation, tafseer, playback. */
export default function ReaderSettings({
  open,
  onClose,
  arabicSize,
  transSize,
  onArabicSize,
  onTransSize,
  lang,
  onLang,
  showTrans,
  onToggleTrans,
  showTafseer,
  onToggleTafseer,
  tafseerEdition,
  onTafseerEdition,
  speed,
  onSpeed,
  autoScroll,
  onAutoScroll,
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Reading settings" className="qr-settings">
      <div className="qr-set-group">
        <div className="qr-set-head">Text</div>
        <div className="qr-set-preview" style={{ '--qr-ar': arabicSize, '--qr-tr': transSize }}>
          <div className="qr-set-preview-ar" lang="ar" dir="rtl">ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ</div>
          <div className="qr-set-preview-tr">All praise is for Allah, Lord of all worlds.</div>
        </div>
        <label className="qr-set-slider">
          <span className="qr-set-label"><span>Arabic size</span><small className="ui-tabular">{arabicSize.toFixed(1)}</small></span>
          <input type="range" className="ui-range" min="1.2" max="2.5" step="0.1" value={arabicSize}
            onChange={(e) => onArabicSize(parseFloat(e.target.value))} />
        </label>
        <label className="qr-set-slider">
          <span className="qr-set-label"><span>Translation size</span><small className="ui-tabular">{transSize.toFixed(1)}</small></span>
          <input type="range" className="ui-range" min="0.8" max="1.4" step="0.1" value={transSize}
            onChange={(e) => onTransSize(parseFloat(e.target.value))} />
        </label>
      </div>

      <div className="qr-set-group">
        <div className="qr-set-head">Translation and tafseer</div>
        <Row label="Show translation"><Toggle checked={showTrans} onChange={onToggleTrans} label="Show translation" /></Row>
        <Row label="Language"><Segmented size="sm" options={LANGS} value={lang} onChange={onLang} label="Translation language" /></Row>
        <Row label="Show tafseer" hint="Explanation under every ayah"><Toggle checked={showTafseer} onChange={onToggleTafseer} label="Show tafseer" /></Row>
        <label className="qr-set-select">
          <span className="qr-set-label"><span>Tafseer edition</span></span>
          <select className="ui-input" value={tafseerEdition} onChange={(e) => onTafseerEdition(e.target.value)}>
            {TAFSEER_EDITIONS.map((ed) => <option key={ed.id} value={ed.id}>{ed.label}</option>)}
          </select>
        </label>
      </div>

      <div className="qr-set-group">
        <div className="qr-set-head">Listening</div>
        <Row label="Playback speed"><Segmented size="sm" options={SPEEDS} value={speed} onChange={onSpeed} label="Playback speed" /></Row>
        <Row label="Auto-scroll" hint="Slowly scrolls the page while you read"><Toggle checked={autoScroll} onChange={onAutoScroll} label="Auto-scroll" /></Row>
      </div>
    </Sheet>
  );
}
