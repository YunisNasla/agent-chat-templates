import { html } from 'htm/preact';
import { useState, useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Icon, Avatar, PersonAvatar, StatusLine, stopTitle, RoomMark, senderOf, handle, mentionAt, usePresence, token, clock, when, stamp, EASE, still } from '../ui.js';
import { agentChange } from './AgentChange.js';
import { ToolCalls } from './ToolCalls.js';
import { RunReport } from './RunReport.js';
import { Text } from './Text.js';

const MANAGER = { id: 'manager', name: 'Manager' };

// manager: the Manage agents chat, with the built-in manager. It has no agent record, no Details and no name over its messages.
// item: the message an Activity row stands for; the chat opens at it instead of at the end.
export function Conversation({ agent, room, manager, agents, messages, typing, drafts, detailsOpen, defaultModel, item, actions }) {
  const key = agent ? agent.id : manager ? 'manager' : 'room:' + room.id;
  const name = agent ? agent.name : manager ? 'Manage agents' : room.name;
  const scroller = useRef(null);
  const [ready, setReady] = useState(false);

  // Only messages that arrive after the first paint animate in.
  useEffect(() => { requestAnimationFrame(() => setReady(true)); }, []);

  // Follow new messages only while the reader is near the bottom. Your own always scrolls down, and so do
  // the thinking dots as they appear: only something you did here starts them.
  // seen: the lowest edge of the chat the reader has reached. Only scrolling up lowers it, so neither a smooth scroll
  // still on its way down nor a growing message box counts as having scrolled up.
  const seen = useRef(0), top = useRef(0), count = useRef(0), dots = useRef(false), said = useRef(0);
  // Read during render: the DOM has not been patched yet. 80px is about a message, and less than one wheel notch (100).
  // Tool calls, a run's approval and the answer arrive on a message already here, so they count too.
  const landed = messages.reduce((n, m) => n + (m.approval ? 1 : 0) + (m.text ? 1 : 0), 0);
  const grown = messages.reduce((n, m) => n + (m.calls?.length ?? 0), landed);
  const now = scroller.current;
  const near = !now || now.scrollHeight - Math.max(seen.current, now.scrollTop + now.clientHeight) < 80;

  // The first message that arrived out of view; the New messages button goes to it.
  const [missed, setMissed] = useState(null);
  const jump = usePresence(false, '--duration-pop-out');
  const rowOf = (id) => scroller.current.querySelector(`[data-id="${CSS.escape(id)}"]`);
  // Its first lines are above the message box. 80px: past the box's fade and a line or two.
  const inView = (row) => scroller.current.scrollTop + scroller.current.clientHeight >= row.offsetTop + Math.min(80, row.offsetHeight);
  // Scrolls to where a row starts, under the header. The end of the chat stops it first, so a short row just shows at the bottom
  // and one taller than the window opens at its first line. offsetTop, as it ignores the rise of an arriving message.
  const goTo = (row, behavior) => {
    const el = scroller.current, start = row.previousElementSibling?.matches('.day') ? row.previousElementSibling : row;
    const to = start.offsetTop - token('--toolbar-height') - 24;
    el.scrollTo({ top: to, behavior: still() ? 'instant' : behavior });
    seen.current = Math.min(to + el.clientHeight, el.scrollHeight);
  };
  useLayoutEffect(() => {
    const el = scroller.current;
    const from = count.current, more = landed > said.current;
    const mine = messages.length > from && messages.at(-1).from === 'me';
    const started = typing === key && !dots.current;
    count.current = messages.length;
    said.current = landed;
    dots.current = typing === key;
    const rows = el.querySelector('.messages').children;
    if (!rows.length) return;
    if (!near && !mine && !started) {
      const m = messages.slice(from).find((x) => x.from) ?? (more ? messages.findLast((x) => x.from) : null);
      if (m && !missed && !inView(rowOf(m.id))) { setMissed(m.id); jump.show(); }
      return;
    }
    const target = !ready && item && rowOf(item);
    if (target) {
      target.scrollIntoView({ behavior: 'instant' });
      seen.current = el.scrollTop + el.clientHeight;
      return;
    }
    goTo((!ready && [...rows].findLast((r) => r.matches('.new-divider'))) || rows[rows.length - 1], ready ? 'smooth' : 'instant');
  }, [messages.length, grown, typing === key]);
  const onScroll = (e) => {
    const el = e.currentTarget, edge = el.scrollTop + el.clientHeight;
    seen.current = el.scrollTop < top.current ? edge : Math.max(seen.current, edge);
    top.current = el.scrollTop;
    if (missed && inView(rowOf(missed))) { setMissed(null); jump.hide(); }
  };
  const showMissed = () => {
    if (missed) goTo(rowOf(missed), 'smooth');
    document.getElementById('composer-input').focus({ preventScroll: true }); // the button is about to go
  };

  // Stop replaces Send while anything here is working: this agent's run or reply, or any running agent in the room.
  const runningIds = !room ? [] : agents.filter((a) => !a.deleted && a.status === 'running' && room.members.includes(a.id)).map((a) => a.id);
  const busy = agent ? agent.status === 'running' || typing === key : manager ? typing === key || messages.some((m) => m.live) : runningIds.length > 0;
  const stop = () => (agent ? actions.stop(agent.id) : manager ? actions.stop(key) : actions.stopAll(key, runningIds));
  const sender = (id) => (id === 'manager' ? MANAGER : senderOf(id, agents));
  // Who an @ can name here. A name with no letters or digits to build a handle from has only a bare "@".
  const members = room ? room.members.map(sender).filter((a) => a.icon && handle(a.name) !== '@') : [];
  // A time header goes before any row that comes more than an hour after the last timed row.
  let last = null;
  const rows = messages.map((m, i) => {
    const header = m.at != null && (last == null || m.at - last > 36e5);
    if (m.at != null) last = m.at;
    return { m, header, first: header || m.from !== messages[i - 1]?.from };
  });

  return html`
    <div class="conversation">
      <div class="thread" ref=${scroller} onScroll=${onScroll} data-ready=${ready}>
        <header class="toolbar">
          ${agent ? html`<${Avatar} agent=${agent} size=${36} />`
            : manager ? html`<span class="side-icon big"><${Icon} name="settings-2" /></span>`
            : html`<${RoomMark} cls="big" />`}
          <div class="toolbar-title">
            <h1>${name}</h1>
            ${agent
              ? html`<${StatusLine} agent=${agent} msgs=${messages} header />`
              : manager ? html`<p class="status-line">Set up, edit and audit your agents</p>`
              : html`<p class="status-line">${room.members.map((id) => sender(id).name).join(', ') || 'No agents yet'}</p>`}
          </div>
          <div class="toolbar-actions">
            ${!manager && html`<button class="icon-btn has-tip" onClick=${actions.toggleDetails} aria-pressed=${detailsOpen} aria-label="Details"><${Icon} name="panel-right" size=${18} /><span class="tip" aria-hidden="true">Details</span></button>`}
            ${agent && (agent.status === 'running'
              ? html`<button key="stop" class="btn pill swap" onClick=${() => actions.stop(agent.id)}
                  title=${stopTitle(agent)}>Stop</button>`
              : html`<button key="run" class="btn pill swap" onClick=${() => actions.runNow(agent.id)}>Run now</button>`)}
          </div>
        </header>

        <ol class="messages" role="list" aria-label="Messages">
          ${rows.map(({ m, header, first }) => html`
            ${header && html`<li key=${'day-' + m.id} class="day">${stamp(m.at)}</li>`}
            <${Message} key=${m.id} m=${m} first=${first}
              sender=${m.from && sender(m.from)} named=${!!room} thread=${key} agent=${agent} agents=${agents} defaultModel=${defaultModel} actions=${actions} />`)}
          ${typing === key && html`
            <li class="thinking" data-tint=${agent?.tint} aria-live="polite">
              <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${manager ? 'Thinking' : `${name} is thinking`}</span>
            </li>`}
        </ol>
      </div>
      <div class="jump" aria-live="polite">
        ${jump.open && html`<button class="btn pill" data-closing=${jump.closing || null} onClick=${showMissed}>New messages<${Icon} name="arrow-down" size=${14} /></button>`}
      </div>
      <${Composer} key=${key} thread=${key} drafts=${drafts} name=${name} placeholder=${manager ? 'Ask to set up, edit or audit agents' : null} tint=${agent?.tint} isRoom=${!!room} members=${members} audit=${!!manager} ready=${ready} busy=${busy} onStop=${stop} onSend=${(text) => actions.send(key, text)} />
    </div>`;
}

// Event rows keep what happened and when; the words are made here. The time header above carries the day.
// The next run is only mentioned while it is still to come.
function eventText({ event, at, names, next }) {
  const time = clock(at);
  if (event === 'stopped') return `Stopped ${names ? `${names} ` : ''}by you, ${time}${next > Date.now() ? `. Next run ${when(next)} is still on.` : ''}`;
  return `Schedule ${event} by you, ${time}`; // paused, resumed
}

// named: in a room, where the name and picture say which agent is speaking. Everywhere else the side is enough.
function Message({ m, first, sender, named, thread, agent, agents, defaultModel, actions }) {
  if (m.event) return html`<li class="event">${eventText(m)}</li>`;
  if (m.new) return html`<li class="new-divider"><span>New</span></li>`;
  if (!m.from) return null; // a time-only row: its header is all it shows
  if (m.from === 'me') return html`<li class="msg mine" data-id=${m.id} data-first=${first} data-tint=${agent?.tint}><span class="sr-only">You, ${clock(m.at)}</span><${Text} text=${m.text} /></li>`;
  return html`
    <li class="msg" data-id=${m.id} data-first=${first}>
      ${named && first ? html`<p class="msg-who">${sender.icon ? html`<${Avatar} agent=${sender} size=${24} />` : html`<${PersonAvatar} person=${sender} size=${24} />`}${sender.name}<span class="sr-only">, ${clock(m.at)}</span></p>`
        : html`<span class="sr-only">${sender.name}, ${clock(m.at)}</span>`}
      ${m.calls && html`<${ToolCalls} m=${m} />`}
      ${m.run ? html`<${RunReport} m=${m} onRunAgain=${agent && agent.status !== 'running' ? () => actions.runNow(agent.id) : null} />`
        : m.text && html`<${Text} text=${m.text} />`}
      ${m.card && html`
        <section class="result-card" aria-label=${m.card.title}>
          <h3>${m.card.title}</h3>
          <dl>${m.card.rows.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
        </section>`}
      ${m.approval && html`<${Approval} a=${m.approval.change ? { ...m.approval, ...agentChange(m.approval, agents, defaultModel) } : m.approval} id=${'approval-' + m.id} onAnswer=${(choice) => actions.approve(thread, m.id, choice)}
        onEdit=${() => actions.editChange(thread, m.id)} onToggle=${() => actions.toggleCard(thread, m.id)} />`}
    </li>`;
}

// An action waiting on your OK. Edge, wash and label follow the state (app.css .approval);
// Preview shows what the action will do, before and after you answer. An agent change (AgentChange.js) brings its own body and fold.
// The card closes down to its header, by its button or once answered (main.js approve). `closed` is kept on the message,
// so it survives a visit to another chat.
function Approval({ a, id, onAnswer, onEdit, onToggle }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const answer = (choice) => { toggle.current.focus({ preventScroll: true }); onAnswer(choice); }; // the pressed button goes away
  // An agent card can be taller than the chat: answered from its foot, its header may end up above the view.
  const settle = (e) => a.body && a.closed && e.target === e.currentTarget && e.target.parentNode.scrollIntoView({ block: 'nearest', behavior: still() ? 'instant' : 'smooth' });
  const s = a.state || 'pending';
  const label = { pending: 'Awaiting approval', sending: 'Approved', approved: 'Approved', failed: a.failed, denied: 'Denied', stopped: 'Run stopped' }[s];
  const fold = a.preview ? html`
    <dl>${a.preview.rows.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    ${a.preview.body && html`<p class="draft-body">${a.preview.body}</p>`}
    ${a.preview.tip && html`<div class="callout"><${Icon} name="info" /><p>${a.preview.tip}</p></div>`}` : a.fold;
  const rest = html`
      ${a.body}
      ${fold && html`<div class="draft" id=${id} data-open=${open} inert=${!open}><div class="draft-inner">${fold}</div></div>`}
      <div class="card-actions" aria-live="polite">
        ${s === 'pending' || s === 'failed'
          ? html`<button key="yes" class="btn primary small swap" onClick=${() => answer('approve')}>${s === 'failed' ? 'Try again' : 'Approve'}</button>
                 <button key="no" class="btn deny small swap" onClick=${() => answer('deny')}>Deny</button>`
          : html`<p key=${s} class="card-done" data-state=${s}>${s === 'sending' ? html`<span class="spinner" aria-hidden="true"></span>${a.doing}…`
              : s === 'approved' ? html`<${Icon} name="check" size=${14} />${a.done}` : a.notDone}</p>`}
        ${a.canEdit && html`<button key="edit" class="btn small ghost push" onClick=${onEdit}><${Icon} name="pencil" size=${14} />Edit</button>`}
        ${fold && html`<button key="fold" class="btn small ghost ${a.canEdit ? '' : 'push'}" aria-expanded=${open} aria-controls=${id} onClick=${() => setOpen(!open)}>${a.foldLabel ?? 'Preview'}<${Icon} name="chevron-down" size=${14} /></button>`}
      </div>`;
  return html`
    <section class="result-card approval" data-state=${s} aria-label=${a.title}>
      <div class="card-top">
        <div aria-live="polite"><p class="card-label" key=${label}>${label}</p></div>
        <button ref=${toggle} class="btn small ghost" aria-expanded=${!a.closed} aria-controls=${id + '-card'} onClick=${onToggle}>${a.closed ? 'Open card' : 'Close card'}<${Icon} name="chevron-down" size=${14} /></button>
      </div>
      <h3>${a.title}</h3>
      <p class="card-meta">${a.meta}</p>
      <div class="draft card-fold" id=${id + '-card'} data-open=${!a.closed} inert=${!!a.closed} onTransitionEnd=${settle}><div class="draft-inner">${rest}</div></div>
    </section>`;
}

function Composer({ thread, drafts, name, placeholder, tint, isRoom, members, audit, ready, busy, onStop, onSend }) {
  const [text, setText] = useState(drafts[thread] ?? '');
  const write = (t) => { drafts[thread] = t; setText(t); }; // kept in App, so it survives a visit to another chat
  const file = useRef(null);
  const input = useRef(null);
  const box = useRef(null);
  const size = useRef(null); // { one: one-line textarea height; ta, box, r: last textarea height, box height, corner radius }
  // A pill while the text fits on one line between the buttons; once it wraps, the box stacks (text on top, buttons below).
  // The box eases only when it stacks or unstacks (or a change lands mid-ease); other height changes stay instant.
  // Animating the box (not the textarea) keeps the bottom-aligned buttons still while the top edge moves.
  // data-stack is set here, not in the template, so a render never resets it.
  // shortcut: a window resize that re-wraps the text leaves the layout stale until the next change; add a ResizeObserver if it shows.
  useLayoutEffect(() => {
    const el = box.current, ta = input.current;
    const was = el.dataset.stack === 'true';
    el.dataset.stack = 'false'; // measure the text in the one-row width, so it only unstacks once it fits there again
    if (!size.current) { // measured empty: the box may open with a long draft in it
      ta.value = '';
      size.current = { one: ta.offsetHeight };
      ta.value = text;
    }
    const s = size.current;
    const stack = ta.offsetHeight > s.one;
    el.dataset.stack = stack;
    const h = ta.offsetHeight;
    if (h === s.ta && stack === was) return; // nothing moved: let a running ease finish
    const running = el.getAnimations().filter((a) => a.id === 'grow'); // not the focus ring's transition
    const from = running.length ? el.getBoundingClientRect().height : s.box; // a running box restarts from where it is
    const fromR = running.length ? getComputedStyle(el).borderTopLeftRadius : s.r;
    running.forEach((a) => a.cancel());
    const to = el.offsetHeight, r = getComputedStyle(el).borderTopLeftRadius;
    if ((running.length || stack !== was) && !still() && from != null && from !== to) {
      el.animate([{ height: `${from}px`, borderRadius: fromR, overflow: 'clip' }, { height: `${to}px`, borderRadius: r, overflow: 'clip' }],
        { duration: token(to > from ? '--duration-medium' : '--duration-fast'), easing: EASE, id: 'grow' }); // = .draft open/close
    }
    s.ta = h; s.box = to; s.r = r;
  }, [text]);

  // Typing @ in a room lists its agents over the box, narrowed by what follows the @. The text box keeps focus throughout.
  const [at, setAt] = useState(null); // the mention being typed (mentionAt)
  const [sel, setSel] = useState(-1); // none until you point or press an arrow, so Enter still sends
  const skip = useRef(null); // where the mention Escape closed starts, so typing on doesn't reopen it
  const list = useRef(null);
  const rows = useRef([]); // the last ones shown, held while the list fades out
  const pop = usePresence(false, '--duration-menu-out');
  const found = at ? members.filter((a) => handle(a.name).includes(at.query.slice(1))) : [];
  const listed = found.length > 0;
  if (listed) rows.current = found;
  const on = Math.min(sel, rows.current.length - 1);
  const typed = (e) => {
    const ta = e.currentTarget, m = mentionAt(ta.value, ta.selectionStart);
    write(ta.value);
    if (m?.start !== skip.current) skip.current = null;
    setAt(skip.current === null ? m : null);
    if (m) setSel(-1); // not on the way out: the picked row stays lit while the list fades
  };
  const pick = (a) => {
    const ta = input.current;
    ta.setSelectionRange(at.start, at.end + (text[at.end] === ' ' ? 1 : 0)); // the space after it is part of what goes in
    document.execCommand('insertText', false, handle(a.name) + ' '); // old, but the only way that keeps Ctrl+Z. It fires onInput, which closes the list
  };
  const listKeys = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) setSel(((on < 0 && step < 0 ? 0 : on) + step + found.length) % found.length); // from none: ↓ first, ↑ last
    else if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && on >= 0) pick(found[on]);
    else if (e.key === 'Escape') { skip.current = at.start; setAt(null); }
    else { if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab', 'Enter'].includes(e.key)) setAt(null); return; }
    e.preventDefault();
  };
  useLayoutEffect(() => {
    if (!listed) return pop.hide();
    pop.show();
    const away = (e) => { if (!list.current?.contains(e.target)) setAt(null); };
    const quit = () => setAt(null);
    addEventListener('pointerdown', away, true);
    addEventListener('blur', quit);
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('blur', quit); };
  }, [listed]);
  useLayoutEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [on, at]);

  const submit = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return; // the draft waits until the run ends or is stopped
    onSend(t);
    write('');
  };
  // shortcut: sends the file name only; upload once the agent service takes files.
  const attach = (e) => { const f = e.currentTarget.files[0]; if (f) onSend(`Attached ${f.name}`); e.currentTarget.value = ''; };
  const sendLabel = !busy ? 'Send' : isRoom ? 'Stop all agents' : 'Stop';
  return html`
    <form class="composer" onSubmit=${submit} data-ready=${ready} data-tint=${tint}>
      <div class="composer-box" ref=${box}>
        <input type="file" ref=${file} hidden onChange=${attach} />
        <button type="button" class="attach has-tip" disabled=${busy} onClick=${() => file.current.click()} aria-label="Attach a file"><${Icon} name="plus" /><span class="tip" aria-hidden="true">Attach a file</span></button>
        ${audit && html`<button type="button" class="composer-tool has-tip" disabled=${busy} onClick=${() => onSend('/audit')} aria-label="Audit"><${Icon} name="shield-check" /><span class="tip" aria-hidden="true">Audit</span></button>`}
        <label class="sr-only" for="composer-input">${placeholder || `Message ${name}`}</label>
        <textarea id="composer-input" ref=${input} rows="1" placeholder=${placeholder || `Message ${name}`} value=${text}
          aria-autocomplete=${isRoom ? 'list' : null} aria-controls=${listed ? 'mention-list' : null} aria-activedescendant=${listed && on >= 0 ? 'mention-' + on : null}
          onInput=${typed}
          onKeyDown=${(e) => { if (listed && !e.isComposing) listKeys(e); if (!e.defaultPrevented && e.key === 'Enter' && !e.shiftKey && !e.isComposing) submit(e); }}></textarea>
        <button class="send has-tip" type=${busy ? 'button' : 'submit'} data-busy=${busy} disabled=${!busy && !text.trim()}
          onClick=${busy ? (e) => { e.preventDefault(); onStop(); } : null}
          aria-label=${sendLabel}>
          <span class="send-icon arrow"><${Icon} name="arrow-up" size=${16} /></span>
          <span class="send-icon stop"><${Icon} name="square" size=${12} /></span>
          <span class="tip" aria-hidden="true">${sendLabel}</span>
        </button>
      </div>
      ${pop.open && html`
        <ul class="menu mention-menu" id="mention-list" ref=${list} role="listbox" aria-label="Agents in this room" data-closing=${pop.closing || null}
          onMouseDown=${(e) => e.preventDefault()} onMouseLeave=${() => !pop.closing && setSel(-1)}>
          ${rows.current.map((a, n) => html`
            <li key=${a.id} id=${'mention-' + n} role="option" aria-selected=${n === on} class="palette-item"
              onMouseMove=${() => n !== on && setSel(n)} onClick=${() => pick(a)}><${Avatar} agent=${a} size=${24} /><span>${handle(a.name)}</span></li>`)}
        </ul>`}
    </form>`;
}
