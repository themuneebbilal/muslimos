import React from 'react';
import { Card, Progress } from '../ui';
import { IconCheck } from '../Icons';

/** Compact daily checklist with real checkboxes. */
export default function DailyChecklist({ items, checked, onToggle }) {
  const done = items.filter((item) => checked[item.id]).length;

  return (
    <Card as="section" className="wr-checklist" aria-labelledby="wr-checklist-title">
      <div className="wr-checklist-head">
        <h2 className="ui-section-title" id="wr-checklist-title">Daily checklist</h2>
        <span className="wr-meta ui-tabular">{done} of {items.length} done</span>
      </div>
      <Progress value={items.length ? done / items.length : 0} label="Daily checklist progress" className="wr-checklist-bar" />
      <ul className="wr-checklist-list">
        {items.map((item) => {
          const isOn = !!checked[item.id];
          return (
            <li key={item.id}>
              <label className={`wr-check${isOn ? ' is-on' : ''}`}>
                <input type="checkbox" checked={isOn} onChange={() => onToggle(item.id)} />
                <span className="wr-check-box" aria-hidden="true">{isOn && <IconCheck size={12} />}</span>
                <span className="wr-check-label">{item.label}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
