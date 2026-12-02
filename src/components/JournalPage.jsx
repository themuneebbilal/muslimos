import { createPortal } from 'react-dom';
import React, { useMemo, useState } from 'react';
import { IconJournal, IconTrash } from './Icons';
import { Button, Card, Chip, EmptyState, IconButton, Page, PageHeader, Pill, Sheet } from './ui';
import {
  deleteJournalEntry,
  getDailyJournalPrompt,
  getJournalEntries,
  JOURNAL_ANCHORS,
  JOURNAL_MOODS,
  saveJournalEntry,
} from '../utils/journalStore';
import '../styles/pages/journal.css';

// Render sheets on <body> so no transformed ancestor can trap their fixed positioning.
function BodySheet(props) {
  return props.open ? createPortal(<Sheet {...props} />, document.body) : null;
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(date) {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(date) === dayKey(today)) return 'Today';
  if (dayKey(date) === dayKey(yesterday)) return 'Yesterday';
  return date.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function groupByDay(entries) {
  const groups = [];
  const index = new Map();
  entries.forEach((entry) => {
    const date = new Date(entry.createdAt);
    if (Number.isNaN(date.getTime())) return;
    const key = dayKey(date);
    if (!index.has(key)) {
      const group = { key, label: dayLabel(date), items: [] };
      index.set(key, group);
      groups.push(group);
    }
    index.get(key).items.push({ ...entry, date });
  });
  return groups;
}

function ChipGroup({ id, label, options, value, onChange }) {
  return (
    <div className="jr-field" role="group" aria-labelledby={id}>
      <div className="jr-label" id={id}>{label}</div>
      <div className="jr-chip-grid">
        {options.map((item) => (
          <Chip key={item} size="sm" active={value === item} onClick={() => onChange(item)}>{item}</Chip>
        ))}
      </div>
    </div>
  );
}

export default function JournalPage() {
  const [entries, setEntries] = useState(() => getJournalEntries());
  const [mood, setMood] = useState('Calm');
  const [anchor, setAnchor] = useState('General');
  const [text, setText] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const prompt = useMemo(() => getDailyJournalPrompt(), []);
  const groups = useMemo(() => groupByDay(entries), [entries]);

  function handleSave() {
    if (!text.trim()) return;
    setEntries(saveJournalEntry({ text, mood, anchor }));
    setText('');
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    setEntries(deleteJournalEntry(pendingDelete.id));
    setPendingDelete(null);
  }

  return (
    <Page className="jr-page">
      <PageHeader
        eyebrow="Practice"
        title="Journal"
        titleAr="يَوْمِيَّات"
        subtitle="A private place for gratitude, lessons and moments between prayers."
      />

      <div className="jr-layout">
        <div className="jr-side">
          <Card className="jr-composer" padding="lg">
            <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
              <label className="jr-label" htmlFor="jr-text">New reflection</label>
              <p className="jr-prompt">{prompt}</p>
              <textarea
                id="jr-text"
                className="ui-input jr-textarea"
                placeholder="One sincere line: a dua, a lesson, a moment of sabr…"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleSave(); }
                }}
                rows={5}
              />
              <ChipGroup id="jr-anchor" label="After which prayer" options={JOURNAL_ANCHORS} value={anchor} onChange={setAnchor} />
              <ChipGroup id="jr-mood" label="Mood" options={JOURNAL_MOODS} value={mood} onChange={setMood} />
              <div className="jr-actions">
                <span className="jr-note">Saved only on this device.</span>
                <Button type="submit" variant="primary" disabled={!text.trim()}>Save entry</Button>
              </div>
            </form>
          </Card>
        </div>

        <section className="jr-entries" aria-labelledby="jr-entries-h">
          <div className="jr-entries-head">
            <h2 className="ui-section-title" id="jr-entries-h">Your reflections</h2>
            {entries.length > 0 && <span className="ui-muted ui-tabular jr-count">{entries.length} saved</span>}
          </div>

          {groups.length === 0 ? (
            <Card className="jr-empty">
              <EmptyState
                icon={<IconJournal size={22} />}
                title="No reflections yet"
                body="Write one line after your next prayer. It stays on this device and builds into a quiet record of your days."
              />
            </Card>
          ) : (
            groups.map((group) => (
              <div className="jr-day" key={group.key}>
                <h3 className="jr-day-label">{group.label}</h3>
                <ol className="jr-timeline">
                  {group.items.map((entry) => (
                    <li className="jr-entry" key={entry.id}>
                      <div className="jr-entry-meta">
                        <time className="ui-tabular" dateTime={entry.date.toISOString()}>{formatTime(entry.date)}</time>
                        <Pill tone="accent">{entry.anchor}</Pill>
                        <Pill tone="gold">{entry.mood}</Pill>
                        <IconButton
                          label="Delete entry"
                          variant="ghost"
                          size="sm"
                          className="jr-delete"
                          onClick={() => setPendingDelete(entry)}
                        >
                          <IconTrash size={16} />
                        </IconButton>
                      </div>
                      <p className="jr-entry-text">{entry.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ))
          )}
        </section>
      </div>

      <BodySheet open={!!pendingDelete} onClose={() => setPendingDelete(null)} title="Delete this reflection?">
        {pendingDelete && <p className="jr-confirm-quote">{pendingDelete.text}</p>}
        <div className="jr-confirm-actions">
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>Keep</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </BodySheet>
    </Page>
  );
}
