import { html } from 'htm/preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { ICONS } from './icons.js';
import { lookToward, lookAway } from './agent-icons.js';
import { WEEKDAYS } from './data.js';

// Icon markup comes from our own static modules, never from user or agent text.
export const Icon = ({ name, size = 16 }) =>
  html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ICONS[name] }} />`;

export { Avatar } from './agent-icons.js';
export { lookToward, lookAway };

export const MAX_PINS = 3; // tiles atop the sidebar

// A token from tokens.css as a number: ms for times, px for sizes.
const tokens = getComputedStyle(document.documentElement);
export const token = (name) => parseFloat(tokens.getPropertyValue(name));

// Motion settings for animations started from JS.
export const EASE = tokens.getPropertyValue('--ease-out').trim();
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The hovered item's Roxie turns to look at the pointer. Returns [onPointerMove, onPointerLeave];
// each call keeps its own Roxie, so two lists on screen don't drop each other's.
export function pointerLook(selector) {
  let watching = null;
  return [
    (e) => {
      const svg = e.target.closest(selector)?.querySelector('svg.avatar') || null;
      if (svg !== watching) { lookAway(watching); watching = svg; }
      if (svg) lookToward(svg, e);
    },
    () => { lookAway(watching); watching = null; },
  ];
}

// Every room shares one mark: it only says "this is a room"; the name and last message tell rooms apart.
// cls: '' (row), 'big' or 'huge' (tile).
export const RoomMark = ({ size = 16, cls = '' }) =>
  html`<span class=${'side-icon ' + cls}><${Icon} name="messages-square" size=${size} /></span>`;

// Keeps a pane mounted while it plays its exit ([data-closing] in app.css). exit is the token that exit's CSS uses.
// State lives in a ref too, so handlers registered once (Ctrl K) never act on a stale value.
export function usePresence(initial, exit) {
  const [state, setState] = useState(initial ? 'open' : 'closed');
  const now = useRef(state);
  const timer = useRef();
  const set = (s) => { now.current = s; setState(s); };
  const show = () => { clearTimeout(timer.current); set('open'); };
  const hide = () => {
    if (now.current !== 'open') return;
    set('closing');
    timer.current = setTimeout(() => set('closed'), token(exit));
  };
  // Returns whether it is now opening, so callers can remember the choice.
  const toggle = () => (now.current === 'open' ? (hide(), false) : (show(), true));
  return { open: state !== 'closed', closing: state === 'closing', show, hide, toggle };
}

// Opens a dialog and closes it. Spread `props` on the <dialog>. Escape and a click outside call leave(), which is close()
// unless the dialog passes its own onLeave. close(after, how) plays the exit (data-closing = how), then runs `after`.
export function useSheet(onClose, onLeave) {
  const ref = useRef(null);
  const [closing, setClosing] = useState(null);
  const pressed = useRef(false); // the press started outside the card. Not a double-click's second one: its first may have just opened this
  const close = (after = onClose, how = true) => { if (closing) return; setClosing(how); setTimeout(after, token('--duration-fast')); }; // = .sheet[data-closing]
  const leave = () => { if (!closing) (onLeave ?? close)(); };
  const now = useRef();
  now.current = leave; // the key listener is added once and must not act on stale values
  // On the backdrop, not the card's own padding. A dropdown can reach past the card, so the target has to be the dialog too.
  const outside = (e) => {
    const r = ref.current.getBoundingClientRect();
    return e.target === ref.current && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  };

  useEffect(() => {
    const el = ref.current, from = document.activeElement;
    el.showModal();
    // Not the `cancel` event: Chrome closes the dialog on a second Escape even when `cancel` was prevented.
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (!e.repeat && [...document.querySelectorAll('dialog[open]')].at(-1) === el) now.current(); // only the one on top
    };
    addEventListener('keydown', onKey);
    return () => { removeEventListener('keydown', onKey); from.focus(); }; // back to where it was, if that's still there
  }, []);

  return { ref, close, leave, closing, props: {
    ref, 'data-closing': closing, onMouseDown: (e) => { pressed.current = e.detail < 2 && outside(e); }, onClick: (e) => { if (pressed.current && outside(e)) leave(); },
  } };
}

// The browser centres a letter's spacing, not its shape, so an R, L or Y leans to one side. How far the drawn
// letters sit right of the middle, in em; padding twice that on the right centres them.
const pen = document.createElement('canvas').getContext('2d');
function lean(text) {
  pen.font = '582 100px Geist'; // .person's font: --weight-semibold in tokens.css
  const m = pen.measureText(text);
  return (m.actualBoundingBoxRight - m.actualBoundingBoxLeft - m.width) / 200;
}
export const PersonAvatar = ({ person, size = 24 }) => {
  const pad = lean(person.initials) * 2;
  return html`<span class="person" style=${{ '--size': size + 'px', paddingRight: Math.max(pad, 0) + 'em', paddingLeft: Math.max(-pad, 0) + 'em' }} aria-hidden="true">${person.initials}</span>`;
};

// The agent behind an id, deleted ones included. An id the app doesn't know still gets a name and a "?" circle (PersonAvatar).
export const senderOf = (id, agents) => agents.find((a) => a.id === id) ?? { name: 'Unknown sender', initials: '?' };

// How rooms mention an agent. No two agents may share one (AgentSheet).
// shortcut: derived from the display name (Morning Brief → @morning-brief); read the agent's stored internal name once agents carry one.
export const handle = (name) => '@' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// The @mention being typed at the caret, or null. Not the @ inside an email address.
export function mentionAt(text, caret) {
  const m = /(?<!\w)@([\w-]*)$/.exec(text.slice(0, caret));
  return m && { start: m.index, end: caret, query: m[0].toLowerCase() };
}

// ---- Status: one state per chat, and the words each place uses for it ----

// How much a run report's finding matters, worst first: the levels of an agent's Alerts setting (NOTIFY_LEVELS in data.js).
export const LEVELS = {
  urgent: { label: 'Urgent', icon: 'triangle-alert', tone: 'danger' },
  action: { label: 'Action needed', icon: 'circle-arrow-right', tone: 'action' },
  info: { label: 'Info', icon: 'info', tone: 'muted' },
};
export const levelOf = ({ level }) => (Object.hasOwn(LEVELS, level) ? level : 'info'); // one the app doesn't know still shows

// What one approval is waiting on or came to: awaiting, sending, approved, denied, failed, stopped (with its run), or null for any other message.
const approvalState = (m) => (m.approval ? m.approval.state ?? 'awaiting' : null);

// A run stopped partway on its own approval, until you answer it or its action works. An approval on any other message holds nothing up.
export const held = (m) => !!m.live && ['awaiting', 'failed'].includes(approvalState(m));

// Everything waiting on you, newest first: Activity's rows and the sidebar's counts. Worked out from the chats, so it follows your answers.
// An approval stays until you answer it, and comes back if its action fails. A failed run stays until the agent runs again.
// A report's findings stay until you open the agent's chat (unseen, cleared in main.js). Only Urgent and Action needed get a tag.
// shortcut: agents' own chats only; add the room threads once agents ask for approval in rooms.
export function waiting(agents, threads) {
  return agents.flatMap((a) => {
    const msgs = threads[a.id] ?? [], lastRun = msgs.findLast((m) => m.run);
    return msgs.flatMap((m) => {
      const row = (title, tag, tone) => [{ id: m.id, agent: a.id, at: m.at, title, tag, tone }];
      const state = approvalState(m);
      if (state === 'awaiting') return row(m.approval.title, 'Awaiting approval', 'waiting');
      if (state === 'failed') return row(m.approval.title, 'Failed', 'danger');
      if (m.error) return m === lastRun ? row(m.text, 'Run failed', 'danger') : [];
      if (!m.unseen || !m.run?.findings?.length) return [];
      const worst = LEVELS[Object.keys(LEVELS).find((l) => m.run.findings.some((f) => levelOf(f) === l))];
      return worst === LEVELS.info ? row(m.text) : row(m.text, worst.label, worst.tone);
    });
  }).sort((x, y) => y.at - x.at);
}

// A chat's state, worst first: awaiting, running, failed, paused or ready. An approval waiting on you outranks everything; one still being carried out is running.
// A failed report only records a past run; a.status says how the last one went.
function chatState(a, msgs = []) {
  if (msgs.some((m) => approvalState(m) === 'awaiting' || held(m))) return 'awaiting';
  if (a.status === 'running' || msgs.some((m) => approvalState(m) === 'sending')) return 'running';
  if (a.status === 'failed' || msgs.some((m) => m.approval?.state === 'failed')) return 'failed';
  return a.status === 'paused' ? 'paused' : 'ready';
}

const STATE = { awaiting: 'Awaiting approval', running: 'Running', failed: 'Failed', paused: 'Paused' }; // ready says what comes next instead
const nextText = (a, lead) => (a.wasPaused ? 'schedule paused' // a manual run on a paused agent
  : a.next ? `${lead} ${when(a.next)}` : 'runs when you start it');

// Sidebar line for an agent with no messages yet: the state and the next run first, so the part that matters survives a narrow column.
function statusShortLine(a, state) {
  const next = nextText(a, 'next');
  if (state === 'running' || state === 'failed') return `${STATE[state]} · ${next}`;
  return STATE[state] ?? cap(next);
}

// That line's tooltip, with the last run too.
function statusLine(a, state) {
  const next = nextText(a, 'next run'), last = a.last ? when(a.last) : 'Never';
  if (state === 'running') return `${a.doing || 'Working'} · ${next}`;
  if (state === 'failed' && a.status === 'failed') return `Last run failed ${last} · ${next}`;
  return `${STATE[state] ?? cap(next)} · last ran ${last}`;
}

// Tooltip for the chat header's Stop button.
export const stopTitle = (a) => (isManual(a) ? 'Ends this run'
  : a.wasPaused ? 'Ends this run. The schedule stays paused.' : 'Ends this run. Scheduled runs continue.');

// The chat header's words for its state; the sidebar's dots and tooltips use them too.
// The time is the failed run's, so a failed approval has none.
export function headerStatus(a, msgs) {
  const state = chatState(a, msgs);
  const text = state === 'running' ? 'Running task'
    : state === 'failed' ? (a.status === 'failed' && a.last ? `Failed task ${clock(a.last)}` : 'Failed task')
    : STATE[state] ?? 'Ready';
  return { state, text };
}

// header: the chat header's state line; otherwise the sidebar's short line. Keyed by its text, so each change in the header crossfades in (.status-text in app.css).
export function StatusLine({ agent, msgs, header }) {
  const { state, text: title } = headerStatus(agent, msgs);
  const text = header ? title : statusShortLine(agent, state);
  return html`
    <p class="status-line" data-status=${state} aria-live=${header ? 'polite' : null} title=${header ? null : statusLine(agent, state)}>
      ${state !== (header ? 'paused' : 'ready') && html`<${StatusDot} status=${state} />`}<span class="status-text" key=${text}>${text}</span>
    </p>`;
}

// Command palette: the state in a word, or the next run at its shortest ("4:00 PM" today, else "Fri").
export function statusShort(a, msgs) {
  const state = STATE[chatState(a, msgs)];
  if (state) return state;
  if (isManual(a)) return 'Manual';
  return !a.next ? '' : daysAway(a.next) === 0 ? clock(a.next) : cap(dayName(a.next));
}

export const StatusDot = ({ status }) => html`<span class="dot" data-status=${status} aria-hidden="true"></span>`;

// How many items of an agent's (or everyone's, on Activity) wait on you. Stays mounted at zero, holding its last number while it fades out.
export function Count({ n }) {
  const last = useRef(n);
  if (n) last.current = n;
  return html`<span class="count" data-on=${n > 0}>${last.current > 99 ? '99+' : last.current}<span class="sr-only"> waiting</span></span>`;
}

export function formatTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// "Run automatically" off, or no days picked, means the agent runs only when you start it.
export const isManual = (a) => !a.auto || !a.days?.length;

// "Weekdays", "Every day", "Weekends", or the days themselves, Monday first: "Mon, Wed, Fri".
export function scheduleLabel(a) {
  const names = WEEKDAYS.filter(([n]) => a.days.includes(n)).map(([, name]) => name).join(', ');
  return { 'Mon, Tue, Wed, Thu, Fri, Sat, Sun': 'Every day', 'Mon, Tue, Wed, Thu, Fri': 'Weekdays', 'Sat, Sun': 'Weekends' }[names] ?? names;
}

export const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

// The next time this schedule fires, in ms, or null if it never does.
// Runs start at From and repeat every `every` minutes while before Until; once a day runs at From only.
// `now` is a parameter only for testing.
// shortcut: a demo stand-in, not a real scheduler, and nothing stops a run at Until; replace with what the agent service reports.
export function nextRun(a, now = Date.now()) {
  if (isManual(a)) return null;
  const from = toMin(a.from), until = toMin(a.until);
  for (let d = 0; d <= 7; d++) {
    const day = new Date(now); day.setDate(day.getDate() + d);
    if (!a.days.includes(day.getDay())) continue;
    for (let t = from; t === from || (a.every < 1440 && t < until); t += a.every) {
      const at = new Date(day).setHours(0, t, 0, 0); // by the clock, so it holds on daylight-saving days
      if (at > now) return at;
    }
  }
  return null;
}

// ---- Dates: kept as ms and worded here on every draw, so "today" is never yesterday's ----

const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
const daysAway = (t) => Math.round((midnight(t) - midnight(Date.now())) / 864e5); // -1 = yesterday. round: DST days are 23 or 25 hours
export const cap = (text) => text[0].toUpperCase() + text.slice(1);
export const clock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
// "today", "tomorrow", "yesterday", a weekday within a week, then "Dec 22". size: 'short' or 'long' ("Monday", "December 22").
export function dayName(t, size = 'short') {
  const d = daysAway(t);
  return { '-1': 'yesterday', 0: 'today', 1: 'tomorrow' }[d]
    ?? new Date(t).toLocaleDateString('en-US', Math.abs(d) < 7 ? { weekday: size } : { month: size, day: 'numeric' });
}
export const when = (t) => `${dayName(t)} ${clock(t)}`; // mid-sentence: "today 4:00 PM"
// Heads a chat block: "Today 9:12 AM", "Yesterday 9:12 AM", then "Tue, Dec 16 9:12 AM".
export const stamp = (t) => `${daysAway(t) > -2 ? cap(dayName(t))
  : new Date(t).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} ${clock(t)}`;
