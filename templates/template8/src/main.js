import { ErrorBoundary } from './components/ErrorScreen.js'; // first: it logs errors from everything after it
import { render } from 'preact';
import { html } from 'htm/preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import * as demo from './data.js';
import { Sidebar } from './components/Sidebar.js';
import { Conversation } from './components/Conversation.js';
import { Activity } from './components/Activity.js';
import { Details } from './components/Details.js';
import { Welcome } from './components/Welcome.js';
import { SignIn } from './components/SignIn.js';
import { UpdateCard } from './components/UpdateCard.js';
import { StartPicker } from './components/StartPicker.js';
import { AgentSheet, fieldsOf, problems } from './components/AgentSheet.js';
import { proposed, changedFields } from './components/AgentChange.js';
import { RoomSheet } from './components/RoomSheet.js';
import { SettingsSheet } from './components/SettingsSheet.js';
import { Tour, STEPS } from './components/Tour.js';
import { CommandBar } from './components/CommandBar.js';
import { FindBar } from './components/FindBar.js';
import { Resizer } from './components/Resizer.js'; // also sets the rail before first paint
import { nextRun, usePresence, waiting, held, MAX_PINS } from './ui.js';
import { fitTextWeights } from './text-weight.js';

const systemDark = matchMedia('(prefers-color-scheme: dark)');
const wide = matchMedia('(min-width: 1181px)'); // Details fits beside the chat (app.css)
const query = new URLSearchParams(location.search);
const fresh = query.has('welcome'); // ?welcome: start with nothing, as on first open
let posted = 0; // numbers new messages; the agent service will send its own ids

function App() {
  const [agents, setAgents] = useState(() => (fresh ? [] : demo.agents.map((a) => ({ ...a, next: a.status === 'paused' ? null : nextRun(a) }))));
  const [threads, setThreads] = useState(fresh ? {} : demo.threads);
  const [rooms, setRooms] = useState(fresh ? [] : demo.rooms);
  const [view, setView] = useState(fresh ? { kind: 'welcome' } : { kind: 'agent', id: 'brief' });
  // Third pane: open where it fits beside the chat. Below 1180px it would cover the chat (app.css), so it starts
  // closed there and closes when the window narrows; the Details button can still open it over the chat.
  const details = usePresence(wide.matches && localStorage.getItem('sa4-details') !== 'false', '--duration-medium'); // = .app column close in app.css
  const [overlay, setOverlay] = useState(false); // opened in a narrow window, so it floats over the chat (app.css)
  const [sheet, setSheet] = useState(null); // { agent } to edit, { agent: null, draft?, handoff? } to create; with proposal, an approval card's values
  const [starting, setStarting] = useState(false); // the Create an agent picker is open
  const [roomSheet, setRoomSheet] = useState(null); // { room } to edit, { room: null } to create
  const [settings, setSettings] = useState(false); // the Settings card is open: true, or 'key' to start in the API key box
  const [updating, setUpdating] = useState(query.has('update')); // the Update available card is open
  const [tour, setTour] = useState(fresh && !localStorage.getItem('sa4-tour') ? { step: 0 } : null); // the guided tour's card: { step, swap } (Tour.js)
  const [account, setAccount] = useState(demo.account);
  const [hasKey, setHasKey] = useState(demo.connection.hasKey); // whether one is stored; never the key itself
  const [defaultModel, setDefaultModel] = useState(demo.MODELS[0][0]); // for agents and rooms that don't pick their own
  const palette = usePresence(false, '--duration-palette-out');
  const [typing, setTyping] = useState(null); // thread key an agent is replying in (thinking dots)
  const [theme, setTheme] = useState(() => applyTheme()); // 'system', 'light' or 'dark' (index.html)
  const [accent, setAccent] = useState(document.documentElement.dataset.accent); // 'bot' or 'black' (index.html)
  const [, setToday] = useState(() => new Date().toDateString()); // only its change matters: it redraws the day labels
  const drafts = useRef({}); // unsent text by thread key. A ref, so typing redraws only the message box
  const timers = useRef({}); // pending timeouts by agent id, so Stop can cancel a run or reply

  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault(); // Chrome's own Ctrl K, even when ours does nothing: over any other dialog
      if (!document.querySelector('dialog[open]:not(.palette)')) palette.toggle();
    };
    addEventListener('keydown', onKey);
    return () => { removeEventListener('keydown', onKey); Object.values(timers.current).flat().forEach(clearTimeout); };
  }, []);

  // The app stays open for days. Once a minute, and so soon after a PC wakes: a new date redraws every day label,
  // and a next run whose time has passed moves on to the one after. Not mid-run; paused and manual agents have no next.
  useEffect(() => {
    const due = (a) => a.status !== 'running' && a.next && a.next <= Date.now();
    const tick = setInterval(() => {
      setToday(new Date().toDateString());
      setAgents((list) => (list.some(due) ? list.map((a) => (due(a) ? { ...a, next: nextRun(a) } : a)) : list));
    }, 6e4);
    return () => clearInterval(tick);
  }, []);

  // Narrowing past 1180px closes Details; widening brings it back if the saved choice is open. Not saved: it's the window's doing.
  useEffect(() => {
    const onWidth = (e) => {
      setOverlay(false); // narrowing: close in its column; widening: sit beside the chat
      if (!e.matches) details.hide();
      else if (localStorage.getItem('sa4-details') !== 'false') details.show();
    };
    wide.addEventListener('change', onWidth);
    return () => wide.removeEventListener('change', onWidth);
  }, []);

  // Colours flip in one frame: transitions are off for the swap and come back next frame.
  const flipTheme = () => {
    const still = document.createElement('style');
    still.textContent = '*, *::before, *::after, ::backdrop { transition: none !important; }';
    document.head.append(still);
    setTheme(applyTheme());
    document.body.offsetHeight; // apply the new colours now, while transitions are off
    requestAnimationFrame(() => still.remove());
  };
  useEffect(() => {
    systemDark.addEventListener('change', flipTheme); // a chosen light or dark stays as it is
    return () => systemDark.removeEventListener('change', flipTheme);
  }, []);

  const later = (id, ms, fn) => (timers.current[id] ||= []).push(setTimeout(fn, ms));
  const cancel = (id) => { (timers.current[id] || []).forEach(clearTimeout); delete timers.current[id]; };
  const patchAgent = (id, patch) => setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const post = (key, msg) => {
    const id = `msg-${++posted}`;
    setThreads((t) => ({ ...t, [key]: [...(t[key] || []), { id, at: Date.now(), ...msg }] }));
    return id;
  };
  const setMsg = (key, id, fn) => setThreads((t) => ({ ...t, [key]: t[key].map((m) => (m.id === id ? { ...m, ...fn(m) } : m)) }));
  const patchMsg = (key, id, field, change) => setMsg(key, id, (m) => ({ [field]: { ...m[field], ...change } }));
  const quiet = (key) => setTyping((t) => (t === key ? null : t)); // only this chat's dots: another may have started its own
  const reply = (key, text, ms = 1200) => {
    setTyping(key);
    later(key, ms, () => { quiet(key); post(key, { from: key, text }); });
  };
  // Works on one message: each tool call shows as it starts and fills in as it ends.
  // shortcut: sample calls on timers; drive it from the agent service's events once connected.
  // id: the message to fill in, for a run's card; otherwise the first call posts one.
  // end(id, took): what happens after the last call.
  const work = (key, calls, end, id) => {
    const start = Date.now();
    let t = 600;
    calls.forEach((call) => {
      later(key, t, () => {
        const running = { ...call, state: 'running', output: null };
        quiet(key);
        if (id) setMsg(key, id, (m) => ({ calls: [...m.calls, running] }));
        else id = post(key, { from: key, live: true, calls: [running] });
        patchAgent(key, { doing: call.doing });
      });
      t += call.ms;
      later(key, t, () => setMsg(key, id, (m) => ({ calls: m.calls.map((c) => (c.id === call.id ? call : c)) })));
      t += 500;
    });
    later(key, t, () => end(id, Date.now() - start));
  };
  const land = (key, id, answer) => setMsg(key, id, () => ({ ...answer, live: false, at: Date.now() }));
  // An agent's work is over: back to idle, or paused if it was. more: what else changes on it.
  const rest = (id, more) => setAgents((list) => list.map((a) => (a.id === id && a.status === 'running'
    ? { ...a, status: a.wasPaused ? 'paused' : 'idle', wasPaused: false, doing: null, ...more } : a)));
  // A run ends: its card becomes the report.
  // shortcut: every sample run finds nothing new, and lists what the last report left open. The agent service sends the real report.
  const endRun = (id, card, more) => {
    const past = threads[id]?.findLast((m) => m.run && !m.live && !m.stopped && !m.error)?.run;
    const open = [...(past?.findings ?? []).filter((f) => f.level !== 'info'), ...(past?.open ?? [])];
    setMsg(id, card, (m) => ({ ...more, text: 'No changes since my last run', run: { ...m.run, open }, live: false, at: Date.now() }));
    rest(id, { last: Date.now() });
  };
  // Stop: whatever was still live in this chat ends where it is, with the approval it was waiting on.
  const endLive = (key) => setThreads((t) => ({ ...t, [key]: (t[key] || []).map((m) => (m.live
    ? { ...m, live: false, stopped: true, ...(held(m) && { approval: { ...m.approval, state: 'stopped', closed: true } }), calls: m.calls?.map((c) => (c.state === 'running' ? { ...c, state: 'stopped' } : c)) } : m)) }));
  // An agent works through its sample calls, for a run or a chat reply. end and id: as in work.
  const begin = (a, end, id) => {
    patchAgent(a.id, { status: 'running', doing: 'Starting', wasPaused: a.status === 'paused' });
    work(a.id, demo.calls[a.id], end, id);
  };
  // Saves an agent card's values, or an approved proposal's. No id: a new agent, and its id comes back.
  const store = (values) => {
    const next = nextRun(values);
    // Read the agent as it is now, not as it was when the sheet opened: a run may have started or ended since.
    if (values.id) setAgents((list) => list.map((a) => (a.id === values.id
      ? { ...a, ...values, next: a.status === 'paused' || a.wasPaused ? null : next } : a)));
    else {
      const id = 'agent-' + Date.now();
      setAgents((list) => [...list, { ...values, id, status: 'idle', next, last: null }]);
      post(id, {}); // a time-only row
      return id;
    }
  };

  const actions = {
    // Opening an agent's chat, from anywhere, counts as seeing its reports' findings. What needs an answer keeps waiting (ui.js waiting).
    open(next) {
      setView(next);
      if (next.kind === 'agent') setThreads((t) => ({ ...t, [next.id]: t[next.id]?.map((m) => (m.unseen ? { ...m, unseen: false } : m)) }));
      if (next.kind === 'room') setRooms((rs) => rs.map((r) => (r.id === next.id ? { ...r, unread: 0 } : r)));
    },
    send(key, text) {
      post(key, { from: 'me', text });
      const agent = agents.find((a) => a.id === key);
      // shortcut: canned demo replies; ask the manager service once it exists.
      if (key === 'manager' && text.startsWith('/audit')) {
        setTyping(key);
        work(key, demo.calls.manager, (id, took) => land(key, id, { ...demo.audit, took }));
      } else if (demo.calls[key] && agent) {
        setTyping(key);
        begin(agent, (id, took) => {
          land(key, id, { text: 'I checked again. Nothing new since my last result.', took });
          rest(key, agent.status === 'failed' && { status: 'failed' }); // a chat reply doesn't redo the failed run
        });
      } else if (agent || key === 'manager') reply(key, 'Got it. I\'ll work on that now and post the result here when it\'s done.');
    },
    approve(key, id, choice) {
      const { approval: a, live: inRun } = threads[key].find((m) => m.id === id);
      const resume = (ms) => later(key, ms, () => endRun(key, id)); // the run it held up goes on. later(), so Stop still ends it
      const live = a.change && agents.find((x) => x.id === a.change.agent);
      const before = live && fieldsOf(live); // frozen with your answer, so an old card never rewrites itself
      if (choice === 'deny') { patchMsg(key, id, 'approval', { state: 'denied', before, closed: true }); inRun ? resume(1800) : reply(key, a.denyReply, 900); return; }
      if (a.change) { // saved here and now, so there is nothing to wait for
        const { agent, to } = a.change;
        const values = { ...proposed(live, to), id: agent };
        const gone = agent && (!live || live.deleted);
        const failed = gone ? 'This agent was deleted'
          : Object.values(problems(values, agents.filter((x) => !x.deleted && x.id !== agent)))[0];
        patchMsg(key, id, 'approval', failed ? { state: 'failed', failed, closed: !!gone } : { state: 'approved', before, closed: true, created: store(values) });
        return;
      }
      patchMsg(key, id, 'approval', { state: 'sending' });
      // Not later(): Stop cancels the agent's timers, and that must not leave the card stuck on "Sending…".
      setTimeout(() => patchMsg(key, id, 'approval', { state: a.fails ? 'failed' : 'approved', closed: true }), 1600);
      if (inRun) resume(3400);
    },
    // Edit on an agent's approval card: the proposal until it's approved, then the agent itself.
    editChange(key, id) {
      const { state, created, change: { agent, to } } = threads[key].find((m) => m.id === id).approval;
      const live = agents.find((x) => x.id === (agent ?? created));
      if (state === 'approved') return actions.edit(live);
      const values = proposed(live, to);
      setSheet({ agent: live ? { ...live, ...values } : null, draft: values, proposal: { key, id } });
    },
    saveChange({ key, id }, values) {
      const { edited, change: { agent, to } } = threads[key].find((m) => m.id === id).approval;
      const live = agents.find((x) => x.id === agent), next = changedFields(live, values);
      const same = JSON.stringify(next) === JSON.stringify(changedFields(live, to)); // saved untouched: the manager's summary still holds
      patchMsg(key, id, 'approval', { state: null, edited: edited || !same, change: { agent, to: next } });
      setSheet(null);
    },
    toggleCard(key, id) { patchMsg(key, id, 'approval', { closed: !threads[key].find((m) => m.id === id).approval.closed }); },
    runNow(id) {
      // A manual run on a paused agent leaves the schedule paused when it ends or is stopped.
      const a = agents.find((x) => x.id === id), wasPaused = a.status === 'paused';
      const calls = demo.calls[id], card = post(id, { from: id, live: true, run: {}, ...(calls && { calls: [] }) });
      if (calls) return begin(a, (_, took) => (demo.asks[id] ? setMsg(id, card, () => ({ took, approval: demo.asks[id] })) : endRun(id, card, { took })), card);
      patchAgent(id, { status: 'running', doing: 'Starting', wasPaused });
      later(id, 1500, () => patchAgent(id, { doing: 'Reading sources' }));
      later(id, 4500, () => endRun(id, card));
    },
    stop(id) {
      cancel(id);
      endLive(id);
      if (typing === id) setTyping(null);
      const a = agents.find((x) => x.id === id);
      if (!a) return post(id, { event: 'stopped' }); // the manager's chat: only its reply to stop
      patchAgent(id, { status: a.wasPaused ? 'paused' : 'idle', wasPaused: false, doing: null });
      // Say the schedule survives, so Stop isn't mistaken for Pause. Worked out now: a long run can outlast a.next.
      post(id, { event: 'stopped', next: a.next && nextRun(a) });
    },
    stopAll(key, ids) {
      ids.forEach(actions.stop);
      endLive(key);
      const names = ids.map((id) => agents.find((a) => a.id === id).name);
      post(key, { event: 'stopped', names: new Intl.ListFormat('en').format(names) });
    },
    // The schedule switch works mid-run too: the run carries on, and ends paused or idle from wasPaused.
    pause(id) {
      const running = agents.find((x) => x.id === id).status === 'running';
      patchAgent(id, running ? { wasPaused: true, next: null } : { status: 'paused', next: null });
      post(id, { event: 'paused' });
    },
    resume(id) {
      const a = agents.find((x) => x.id === id);
      patchAgent(id, a.status === 'running' ? { wasPaused: false, next: nextRun(a) } : { status: 'idle', next: nextRun(a) });
      post(id, { event: 'resumed' });
    },
    togglePin(id) {
      setAgents((list) => {
        const a = list.find((x) => x.id === id);
        if (!a.pinned && list.filter((x) => x.pinned).length >= MAX_PINS) return list;
        return list.map((x) => (x.id === id ? { ...x, pinned: x.pinned ? 0 : Date.now() } : x));
      });
    },
    // Soft delete: old room messages from this agent still need its name and avatar.
    remove(id) {
      cancel(id);
      delete drafts.current[id];
      patchAgent(id, { deleted: true, pinned: 0 });
      setRooms((rs) => rs.map((r) => ({ ...r, members: r.members.filter((m) => m !== id) })));
      const last = !agents.some((a) => a.id !== id && !a.deleted);
      setView((v) => (last ? { kind: 'welcome' } : v.kind === 'agent' && v.id === id ? { kind: 'activity' } : v));
    },
    edit(agent) { setSheet({ agent }); },
    create(draft) { setSheet({ agent: null, draft }); }, // draft: a welcome template
    newAgent() { setStarting(true); }, // + and ⌘K: pick a starting point first
    save(values) {
      const id = store(values);
      if (id) setView({ kind: 'agent', id });
      setSheet(null);
    },
    createRoom() { setRoomSheet({ room: null }); },
    editRoom(room) { setRoomSheet({ room }); },
    saveRoom(values) {
      if (values.id) {
        setRooms((list) => list.map((r) => (r.id === values.id ? { ...r, ...values } : r)));
        setRoomSheet(null);
        return;
      }
      const id = 'room-' + Date.now();
      setRooms((list) => [...list, { ...values, id, unread: 0 }]);
      post('room:' + id, {});
      setView({ kind: 'room', id });
      setRoomSheet(null);
    },
    removeRoom(id) {
      delete drafts.current['room:' + id];
      setRooms((list) => list.filter((r) => r.id !== id));
      setView((v) => (v.kind === 'room' && v.id === id ? { kind: 'activity' } : v));
    },
    toggleDetails() { setOverlay(!wide.matches); localStorage.setItem('sa4-details', details.toggle()); },
    pickTheme(t) { localStorage.setItem('sa4-theme', t); flipTheme(); },
    pickAccent(a) { localStorage.setItem('sa4-accent', a); flipTheme(); setAccent(a); },
    startTour() { setTour({ step: 0 }); },
    openSettings() { setSettings(true); },
    addKey() { setSettings('key'); },
    keySaved() { setHasKey(true); },
    setDefaultModel,
    // shortcut: no real sign-in; Verify and Sign in both just wait a second. Ask Azure once the agent service can.
    verify() {
      if (account.state === 'verifying') return;
      setAccount((a) => ({ ...a, state: 'verifying' }));
      setTimeout(() => setAccount((a) => (a.state === 'verifying' ? { ...a, state: 'verified' } : a)), 1200); // signed out meanwhile: stays out
    },
    signOut() { setAccount((a) => ({ ...a, state: 'out' })); },
    openPalette() { palette.show(); },
  };

  if (query.has('signin')) return html`
    <${SignIn} failed=${query.get('signin') === 'failed'} />
    ${updating && html`<${UpdateCard} ...${demo.update} onClose=${() => setUpdating(false)} />`}`;

  const agent = view.kind === 'agent' ? agents.find((a) => a.id === view.id) : null;
  const room = view.kind === 'room' ? rooms.find((r) => r.id === view.id) : null;
  const showDetails = details.open && !!(agent || room);
  const live = agents.filter((a) => !a.deleted);
  const items = waiting(live, threads);
  const pinFull = live.filter((a) => a.pinned).length >= MAX_PINS;

  const stop = tour && STEPS[tour.step];
  const card = sheet ?? (stop?.at === 'agent' ? { agent: null } : null);

  return html`
    <div class="app" data-details=${showDetails && !details.closing} data-overlay=${overlay || null} data-tour-on=${tour ? (tour.swap ? 'swap' : '') : null}>
      <${Sidebar} agents=${agents} items=${items} threads=${threads} rooms=${rooms} view=${view} hasKey=${hasKey} actions=${actions} />
      <main class="main"><${ErrorBoundary} key=${view.kind + view.id}>
        ${view.kind === 'welcome' ? html`<${Welcome} actions=${actions} />`
          : view.kind === 'activity'
          ? html`<${Activity} agents=${live} items=${items} actions=${actions} />`
          : view.kind === 'manager'
          ? html`<${Conversation} manager agents=${agents} messages=${threads.manager || []} typing=${typing} drafts=${drafts.current} defaultModel=${defaultModel} actions=${actions} />`
          : html`<${Conversation} agent=${agent} room=${room} agents=${agents}
              messages=${threads[agent ? agent.id : 'room:' + room.id] || []} typing=${typing} drafts=${drafts.current}
              detailsOpen=${showDetails && !details.closing} item=${view.item} actions=${actions} />`}
      <//></main>
      ${showDetails && html`<${Details} closing=${details.closing} agent=${agent} room=${room} agents=${agents} defaultModel=${defaultModel} actions=${actions} />`}
      <${FindBar} />
      <${Resizer} side="sidebar" />
      ${showDetails && !details.closing && !overlay && html`<${Resizer} side="details" />`}
      ${card && html`<${AgentSheet} agent=${card.agent} draft=${card.draft} proposal=${card.proposal} handoff=${card.handoff} tourPage=${stop?.page} agents=${live} defaultModel=${defaultModel} pinFull=${pinFull} onSave=${card.proposal ? (values) => actions.saveChange(card.proposal, values) : actions.save}
        onDelete=${(id) => { actions.remove(id); setSheet(null); requestAnimationFrame(() => document.querySelector('[data-flip="activity"]')?.focus()); }}
        onClose=${() => setSheet(null)} />`}
      ${(starting || stop?.at === 'start') && html`<${StartPicker} onPick=${(draft) => setSheet({ agent: null, draft, handoff: true })} onClose=${() => setStarting(false)} />`}
      ${roomSheet && html`<${RoomSheet} room=${roomSheet.room} rooms=${rooms} agents=${live} defaultModel=${defaultModel} onSave=${actions.saveRoom}
        onDelete=${(id) => { actions.removeRoom(id); setRoomSheet(null); requestAnimationFrame(() => document.querySelector('[data-flip="activity"]')?.focus()); }}
        onClose=${() => setRoomSheet(null)} />`}
      ${(settings || stop?.at === 'settings') && html`<${SettingsSheet} atKey=${settings === 'key'} hasKey=${hasKey} account=${account} theme=${theme} accent=${accent} defaultModel=${defaultModel} actions=${actions} onClose=${() => setSettings(false)} />`}
      ${palette.open && html`<${CommandBar} closing=${palette.closing} agents=${live} threads=${threads} rooms=${rooms} theme=${theme} actions=${actions} onClose=${palette.hide} />`}
      ${tour && html`<${Tour} step=${tour.step} onStep=${(step, swap) => setTour({ step, swap })} onEnd=${() => { localStorage.setItem('sa4-tour', 'done'); setTour(null); }} />`}
    </div>`;
}

await fitTextWeights(); // before the first paint, or the text would change weight on screen
render(html`<${ErrorBoundary}><${App} /><//>`, document.getElementById('app'));
// Status changes animate only after the first paint.
requestAnimationFrame(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = ''; }));
