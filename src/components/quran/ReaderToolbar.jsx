import React, { useRef } from 'react';
import { Button, Chip, IconButton, Segmented, cx } from '../ui';
import { IconAutoScroll, IconForward, IconBack, IconList, IconPause, IconPlay, IconSettings } from '../Icons';
import StarMedallion from './StarMedallion';

const LANGS = [
  { value: 'en', label: 'English' },
  { value: 'ur', label: <span lang="ur" className="qr-ur-label">اردو</span> },
];

/** Global reading options shown once, under the surah header. */
export function ReaderToolbar({ showTrans, showTafseer, lang, onToggleTrans, onToggleTafseer, onLang, onOpenNavigator, onOpenSettings }) {
  return (
    <div className="qr-toolbar">
      <div className="qr-toolbar-group">
        <Chip active={showTrans} onClick={onToggleTrans}>Translation</Chip>
        <Chip active={showTafseer} onClick={onToggleTafseer}>Tafseer</Chip>
        <Segmented size="sm" options={LANGS} value={lang} onChange={onLang} label="Translation language" />
      </div>
      <div className="qr-toolbar-group">
        <Button size="sm" variant="secondary" onClick={onOpenNavigator}>
          <IconList size={15} /> Surahs
        </Button>
        <IconButton label="Reading settings" size="sm" onClick={onOpenSettings}>
          <IconSettings size={17} />
        </IconButton>
      </div>
    </div>
  );
}

/** Press-and-hold helper: click runs onTap, holding 500ms runs onHold instead. */
function useHold(onTap, onHold) {
  const timer = useRef(null);
  const fired = useRef(false);
  const clear = () => { if (timer.current) clearTimeout(timer.current); };
  return {
    onPointerDown: () => {
      fired.current = false;
      clear();
      timer.current = setTimeout(() => { fired.current = true; onHold(); }, 500);
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
    onClick: () => {
      if (fired.current) { fired.current = false; return; }
      onTap();
    },
  };
}

/** Compact sticky bar that slides in once the surah header scrolls away. */
export function ReaderBar({
  visible,
  meta,
  currentAyah,
  progress,
  isPlaying,
  playingRef,
  speed,
  autoScroll,
  onPlay,
  onPrev,
  onNext,
  onPrevSurah,
  onNextSurah,
  onSpeed,
  onAutoScroll,
  onOpenNavigator,
  onOpenSettings,
}) {
  const prevHold = useHold(onPrev, onPrevSurah);
  const nextHold = useHold(onNext, onNextSurah);
  return (
    <div className={cx('qr-bar-wrap', visible && 'is-visible')} aria-hidden={!visible}>
      <div className="qr-bar" role="toolbar" aria-label="Reading controls">
        <button type="button" className="qr-bar-title" onClick={onOpenNavigator} tabIndex={visible ? 0 : -1} aria-label={`${meta.nm}, change surah`}>
          <StarMedallion>{meta.n}</StarMedallion>
          <span className="qr-bar-names">
            <span className="qr-bar-en">{meta.nm} <span className="qr-bar-ar" lang="ar">{meta.ar}</span></span>
            <span className="qr-bar-sub ui-tabular">
              {playingRef ? `Playing ${playingRef}` : `Ayah ${currentAyah} of ${meta.v}`}
            </span>
          </span>
        </button>
        <div className="qr-bar-controls">
          <IconButton label="Previous ayah (hold for previous surah)" variant="ghost" size="sm" className="qr-bar-desk" tabIndex={visible ? 0 : -1} {...prevHold}>
            <IconBack size={16} />
          </IconButton>
          <button type="button" className="qr-bar-play" onClick={onPlay} aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'} tabIndex={visible ? 0 : -1}>
            {isPlaying ? <IconPause size={16} /> : <IconPlay size={16} />}
          </button>
          <IconButton label="Next ayah (hold for next surah)" variant="ghost" size="sm" className="qr-bar-desk" tabIndex={visible ? 0 : -1} {...nextHold}>
            <IconForward size={16} />
          </IconButton>
          <button type="button" className="qr-bar-speed qr-bar-desk ui-tabular" onClick={onSpeed} aria-label={`Playback speed ${speed}x`} tabIndex={visible ? 0 : -1}>
            {speed}×
          </button>
          <IconButton label={autoScroll ? 'Stop auto-scroll' : 'Auto-scroll'} variant="ghost" size="sm" active={autoScroll} className="qr-bar-desk" onClick={onAutoScroll} tabIndex={visible ? 0 : -1}>
            <IconAutoScroll size={16} />
          </IconButton>
          <IconButton label="Reading settings" variant="ghost" size="sm" onClick={onOpenSettings} tabIndex={visible ? 0 : -1}>
            <IconSettings size={16} />
          </IconButton>
        </div>
        <span className="qr-bar-progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></span>
      </div>
    </div>
  );
}
