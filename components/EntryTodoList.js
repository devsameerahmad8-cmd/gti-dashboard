'use client';
import { ENTRY_TODO_ITEMS, normalizeTodo } from '../lib/store';

// Per-entry to-do list for one saved record (card + certificate).
// Shown on the record page right after a New Entry is saved and every
// time the record is opened. Ticks are saved on the record itself
// (see ENTRY_TODO_ITEMS in the store), so they survive a refresh.
// Props: rec, onToggle(index), and the existing page actions for
// preview/print — this component only calls them, it never changes
// how printing works.
export default function EntryTodoList({ rec, onToggle, onPreviewCard, onPrintCard, onPreviewCertificate, onPrintCertificate, verificationUrl }) {
  const todo = normalizeTodo(rec.todo);
  const done = todo.filter(Boolean).length;
  const total = ENTRY_TODO_ITEMS.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const go = [
    null,
    { label: 'View card', onClick: onPreviewCard },
    { label: 'Print card', onClick: onPrintCard },
    { label: 'View certificate', onClick: onPreviewCertificate },
    { label: 'Print certificate', onClick: onPrintCertificate },
    { label: 'Open verification page', href: verificationUrl },
    { label: 'Open verification page', href: verificationUrl },
  ];
  return (
    <div className="panel entry-todo no-print">
      <h2>To-do list — {rec.name}</h2>
      <p className="panel-note">Work through the checks for this entry, top to bottom. Ticks are saved with the record, so they stay ticked if you come back later.</p>
      <div className="entry-todo-progress">
        <div className="entry-todo-track"><span className="entry-todo-fill" style={{ width: pct + '%' }} /></div>
        <span className="entry-todo-count">{done} of {total} done</span>
      </div>
      {done === total && <p className="entry-todo-alldone">✓ All done — this entry is complete.</p>}
      <ul className="entry-todo-list">
        {ENTRY_TODO_ITEMS.map((label, i) => (
          <li key={i} className={todo[i] ? 'done' : ''}>
            <label className="entry-todo-item">
              <input type="checkbox" checked={todo[i]} onChange={() => onToggle(i)} />
              <span className="entry-todo-num">{i + 1}</span>
              <span className="entry-todo-label">{label}</span>
            </label>
            {go[i] && (go[i].href
              ? <a className="btn ghost entry-todo-go" href={go[i].href} target="_blank" rel="noreferrer">{go[i].label}</a>
              : <button className="btn ghost entry-todo-go" type="button" onClick={go[i].onClick}>{go[i].label}</button>)}
          </li>
        ))}
      </ul>
    </div>
  );
}
