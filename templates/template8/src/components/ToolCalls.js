import { html } from 'htm/preact';
import { useState, useRef } from 'preact/hooks';
import { Icon, held, still } from '../ui.js';
import { M365, SOURCES } from '../data.js';
import { count } from './AgentChange.js';

// ---- Words ----

const LIMIT = 20000; // characters of one input or output drawn; Copy still takes all of it
export const rawText = (v) => (typeof v === 'string' ? v : JSON.stringify(v, null, 2));
export const shown = (text) => (text.length > LIMIT ? text.slice(0, LIMIT) : text);

// "0.4s", "18s", "2m 5s"
export function took(ms) {
  if (ms < 9950) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

// What a call does, in words: the service's own, else its source's name, else the tool's raw name.
// Only a finished call gets the past tense, so a failed "Closing 6 tickets" never reads as closed.
export function words(c) {
  const source = [...M365, ...SOURCES].find((s) => s.id === c.source)?.name;
  return c.state === 'done' ? c.done ?? (source ? `Used ${source}` : c.name) : c.doing ?? (source ? `Using ${source}` : c.name);
}

// The line's words. failed is set apart because only it is red.
export function lineOf(m) {
  const { calls = [], live, stopped, took: ms } = m;
  if (live && !held(m)) {
    const now = calls.findLast((c) => c.state === 'running');
    return { text: now ? `${words(now)}…` : 'Thinking…' };
  }
  if (!calls.length) return { text: stopped ? 'Stopped' : null }; // a run that made none: nothing to say once it's done, or while it waits on you
  const n = count(calls.length, 'tool call'), failed = calls.filter((c) => c.state === 'failed').length;
  return { text: stopped ? `Stopped after ${n}` : n, failed: failed ? `${failed} failed` : null, time: !live && !stopped && ms != null ? took(ms) : null };
}

const iconOf = (source) => (M365.some((s) => s.id === source) ? 'cloud' : source === 'folder' ? 'folder-open'
  : SOURCES.find((s) => s.id === source)?.icon ?? 'settings-2');

// ---- The line and its steps ----

// Once open, bring what was opened clear of the message box and the header (scroll-margin in app.css).
const settle = (e) => e.target === e.currentTarget && e.currentTarget.dataset.open === 'true'
  && e.currentTarget.parentNode.scrollIntoView({ block: 'nearest', behavior: still() ? 'instant' : 'smooth' });

// m: a message with calls: [{ id, name, source, state, doing, done, result, input, output, ms }] (data.js), or a run, which may have none yet.
// While a run is on, this line is all the chat shows of it; its report comes when it ends.
export function ToolCalls({ m }) {
  const [open, setOpen] = useState(false);
  const { text, failed, time } = lineOf(m), id = 'calls-' + m.id, { calls = [] } = m;
  if (!text) return null;
  return html`
    <div class="tools">
      <button class="btn small ghost" disabled=${!calls.length} aria-expanded=${calls.length ? open : null} aria-controls=${calls.length ? id : null} onClick=${() => setOpen(!open)}>
        ${m.live && !held(m) && html`<span class="spinner" aria-hidden="true"></span>`}
        <span class="tools-now" key=${text}>${text}${failed && html` · <span data-tone="danger">${failed}</span>`}${time && ` · ${time}`}</span>
        ${calls.length > 0 && html`<${Icon} name="chevron-down" size=${14} />`}
      </button>
      ${calls.length > 0 && html`<div class="draft" id=${id} data-open=${open} inert=${!open} onTransitionEnd=${settle}><div class="draft-inner">
        <ul class="group" role="list" aria-label="Tool calls">${calls.map((c) => html`<${Step} key=${c.id} c=${c} id=${`${id}-${c.id}`} />`)}</ul>
      </div></div>`}
    </div>`;
}

const ENDED = { failed: 'Failed', stopped: 'Stopped' };

function Step({ c, id }) {
  const [open, setOpen] = useState(false);
  const seen = useRef(false); // the raw text is drawn on first open, then kept so closing can animate
  if (open) seen.current = true;
  const failed = c.state === 'failed';
  return html`
    <li class="tool-step">
      <button class="tool-row" aria-expanded=${open} aria-controls=${id} onClick=${() => setOpen(!open)}>
        <${Icon} name=${iconOf(c.source)} />
        <span class="tool-name">${words(c)}</span>
        ${c.state === 'running' ? html`<span class="spinner"><span class="sr-only">Running</span></span>`
          : html`<span class="tool-result" data-tone=${failed ? 'danger' : null}>${ENDED[c.state] ?? c.result}</span>`}
        <${Icon} name="chevron-down" size=${14} />
      </button>
      <div class="draft" id=${id} data-open=${open} inert=${!open} onTransitionEnd=${settle}><div class="draft-inner">
        ${seen.current && html`
          <div class="tool-raw">
            <p class="tool-id">${c.name}${c.ms != null && c.state !== 'running' && ` · ${took(c.ms)}`}</p>
            <${Raw} label="Input" value=${c.input} none="No input." />
            <${Raw} label=${failed ? 'Error' : 'Output'} value=${c.output}
              none=${{ running: 'Waiting for the output…', stopped: 'Stopped before it returned anything.' }[c.state] ?? 'Nothing returned.'} />
          </div>`}
      </div></div>
    </li>`;
}

// Exactly what went in or came out, always as text: it can hold anything, so never render it as HTML.
function Raw({ label, value, none }) {
  const [copied, setCopied] = useState('Copy');
  if (value == null) return html`<div class="tool-part"><h4>${label}</h4></div><p class="tool-none">${none}</p>`;
  const text = rawText(value), part = shown(text);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied('Copied'); } catch { setCopied('Couldn\'t copy'); }
    setTimeout(() => setCopied('Copy'), 1500);
  };
  return html`
    <div class="tool-part"><h4>${label}</h4>
      <button class="btn small ghost" onClick=${copy} aria-live="polite"><span class="tools-now" key=${copied}>${copied}<span class="sr-only"> ${label.toLowerCase()}</span></span></button></div>
    <pre class="manifest" tabindex="0" aria-label=${label}>${part}</pre>
    ${part !== text && html`<p class="tool-none">Showing the first ${LIMIT.toLocaleString('en-US')} of ${text.length.toLocaleString('en-US')} characters. Copy takes all of it.</p>`}`;
}
