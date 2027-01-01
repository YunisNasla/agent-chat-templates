import { html } from 'htm/preact';
import { useState, useRef } from 'preact/hooks';
import { useSheet } from '../ui.js';

// A yes/no question. `no` takes focus, so Enter or a stray click never loses anything.
function Confirm({ title, body, no, yes, onConfirm, onClose }) {
  const { close, leave, props } = useSheet(onClose);
  return html`
    <dialog class="sheet confirm" ...${props} role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-desc">
      <h2 id="confirm-title">${title}</h2>
      <p id="confirm-desc">${body}</p>
      <div class="confirm-actions">
        <button class="btn secondary" autofocus onClick=${leave}>${no}</button>
        <button class="btn danger" onClick=${() => close(onConfirm)}>${yes}</button>
      </div>
    </dialog>`;
}

const LOSES = {
  agent: 'It stops running and leaves its rooms. You can\'t undo this.',
  room: 'Its conversation goes away. You can\'t undo this.',
};
// Asks before an agent or room is deleted. kind: 'agent' or 'room'.
export const ConfirmDelete = ({ kind, name, onConfirm, onClose }) => html`
  <${Confirm} title=${`Delete ${name}?`} body=${LOSES[kind]} no="Cancel" yes="Delete" onConfirm=${onConfirm} onClose=${onClose} />`;

// Values as text, to compare. Sorted: unticking a box and ticking it again moves it to the end of its list, which is no change.
const print = (x) => (!x || typeof x !== 'object' ? JSON.stringify(x)
  : `[${(Array.isArray(x) ? x.map(print) : Object.keys(x).map((k) => k + print(x[k]))).sort()}]`);

// useSheet for a card with fields: with unsaved changes, leaving asks first. Put `question` beside the card's <dialog>.
export function useCard(values, onClose) {
  const opened = useRef(print(values)).current; // useRef keeps the first one
  const [asking, setAsking] = useState(false);
  const sheet = useSheet(onClose, () => (print(values) === opened ? sheet.close() : setAsking(true)));
  const question = asking && html`<${Confirm} title="Discard changes?" body="Your changes won't be saved." no="Keep editing" yes="Discard"
    onConfirm=${() => { setAsking(false); sheet.close(); }} onClose=${() => setAsking(false)} />`;
  return { ...sheet, question };
}
