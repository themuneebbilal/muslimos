import React, { useState } from 'react';
import { Button, Sheet, cx } from '../ui';
import { IconCheck, IconPlus } from '../Icons';
import { COLLECTION_ICONS, COLLECTION_TONES, CollectionIcon } from './useQuranCollections';

const COLOR_LABELS = { gold: 'Gold', emerald: 'Emerald', blue: 'Blue', danger: 'Red' };

/** Inline form to create a collection. Calls onCreate({ name, icon, color }). */
export function NewCollectionForm({ onCreate, onCancel }) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('heart');
  const [color, setColor] = useState('gold');

  function submit(e) {
    e?.preventDefault?.();
    if (!name.trim()) return;
    onCreate({ name, icon, color });
    setName('');
  }

  return (
    <form className="qr-newcol" onSubmit={submit}>
      <label className="qr-field-label" htmlFor="qr-newcol-name">Collection name</label>
      <input
        id="qr-newcol-name"
        className="ui-input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Patience"
        autoFocus
      />
      <div className="qr-field-label">Icon</div>
      <div className="qr-newcol-icons" role="radiogroup" aria-label="Icon">
        {Object.keys(COLLECTION_ICONS).map((ic) => (
          <button
            key={ic}
            type="button"
            role="radio"
            aria-checked={icon === ic}
            aria-label={ic}
            className={cx('qr-newcol-icon', icon === ic && 'is-on')}
            onClick={() => setIcon(ic)}
          >
            <CollectionIcon icon={ic} size={18} />
          </button>
        ))}
      </div>
      <div className="qr-field-label">Colour</div>
      <div className="qr-newcol-colors" role="radiogroup" aria-label="Colour">
        {Object.keys(COLLECTION_TONES).map((cl) => (
          <button
            key={cl}
            type="button"
            role="radio"
            aria-checked={color === cl}
            aria-label={COLOR_LABELS[cl]}
            className={cx('qr-swatch', `tone-${COLLECTION_TONES[cl]}`, color === cl && 'is-on')}
            onClick={() => setColor(cl)}
          />
        ))}
      </div>
      <div className="qr-newcol-actions">
        <Button variant="primary" type="submit" disabled={!name.trim()} onClick={submit}>Create</Button>
        {onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}

/** Sheet to save one ayah into a collection. */
export default function CollectionSheet({ target, collections, onSave, onCreate, onClose }) {
  const [creating, setCreating] = useState(false);
  const open = !!target;

  function handleClose() {
    setCreating(false);
    onClose();
  }

  return (
    <Sheet open={open} onClose={handleClose} title={target ? `Save ${target.surah}:${target.ayah}` : 'Save'}>
      {open && (
        <>
          <div className="qr-sheet-list">
            {collections.map((c) => {
              const saved = !!c.ayahs.find((a) => a.surah === target.surah && a.ayah === target.ayah);
              return (
                <button
                  key={c.id}
                  type="button"
                  className="qr-sheet-row"
                  onClick={() => { onSave(c.id, target.surah, target.ayah); handleClose(); }}
                >
                  <span className={cx('ui-badge-icon sm', COLLECTION_TONES[c.color] !== 'accent' && COLLECTION_TONES[c.color])}>
                    <CollectionIcon icon={c.icon} size={16} />
                  </span>
                  <span className="qr-sheet-row-body">
                    <span className="qr-sheet-row-title">{c.name}</span>
                    <span className="qr-sheet-row-sub ui-tabular">{c.ayahs.length} ayah{c.ayahs.length !== 1 ? 's' : ''}</span>
                  </span>
                  {saved && <span className="qr-saved-tag"><IconCheck size={14} /> Saved</span>}
                </button>
              );
            })}
          </div>
          {creating ? (
            <NewCollectionForm
              onCreate={(data) => {
                const col = onCreate(data);
                setCreating(false);
                if (col) { onSave(col.id, target.surah, target.ayah); handleClose(); }
              }}
              onCancel={() => setCreating(false)}
            />
          ) : (
            <Button variant="ghost" onClick={() => setCreating(true)}>
              <IconPlus size={16} /> New collection
            </Button>
          )}
        </>
      )}
    </Sheet>
  );
}
