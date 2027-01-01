import { html } from 'htm/preact';
import { useState, useRef, useEffect, useLayoutEffect } from 'preact/hooks';
import { Icon, Avatar, StatusLine, StatusDot, Count, headerStatus, usePresence, token, RoomMark, senderOf, pointerLook, MAX_PINS, EASE, still } from '../ui.js';
import { ContextMenu } from './ContextMenu.js';
import { ConfirmDelete } from './ConfirmDelete.js';
import { expandSidebar } from './Resizer.js';
import { plain } from './Text.js';

const isMac = /Mac/.test(navigator.platform);

// ---- FLIP: when tiles or rows come and go, everything else slides from where it was ----
// [data-flip] marks each block that can move. An agent moving between a tile and a row is a
// new block at the other end; its avatar (data-flip="avatar-<id>") flies across and its label fades in.
const rects = (root) => new Map([...root.querySelectorAll('[data-flip]')].map((el) => [el.dataset.flip, el.getBoundingClientRect()]));
const play = (el, frames, duration, delay = 0) =>
  el.animate(frames, { duration, delay, easing: EASE, fill: 'backwards', id: 'flip' });
function move(el, was, now, scale) {
  const dx = was.left - now.left, dy = was.top - now.top, s = scale ? was.width / now.width : 1;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && s === 1) return;
  play(el, [{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], token('--duration'));
}
function flip(root, before) {
  // Start from wherever things are now, mid-flight included: `before` was read with any running transform.
  root.getAnimations({ subtree: true }).forEach((a) => a.id === 'flip' && a.cancel());
  const after = rects(root);
  const reduce = still();
  for (const el of root.querySelectorAll('[data-flip]')) {
    const key = el.dataset.flip;
    if (key.startsWith('avatar-')) continue; // moves with its tile or row, below
    if (before.has(key)) { if (!reduce) move(el, before.get(key), after.get(key)); continue; }
    const av = el.querySelector('[data-flip^="avatar-"]');
    const from = av && before.get(av.dataset.flip);
    if (!from) { play(el, [{ opacity: 0, transform: reduce ? 'none' : 'scale(0.95)' }, { opacity: 1, transform: 'none' }], token('--duration-medium')); continue; }
    if (!reduce) move(av, from, after.get(av.dataset.flip), true);
    // The avatar leads; name, status dot and selection land just behind it.
    el.querySelectorAll('.flip-fade').forEach((f) => play(f, [{ opacity: 0, filter: 'blur(2px)' }, { opacity: 1, filter: 'none' }], token('--duration-medium'), 60));
    el.querySelectorAll('.pin-avatar .dot').forEach((d) => play(d, [{ opacity: 0, transform: reduce ? 'none' : 'scale(0.6)' }, { opacity: 1, transform: 'none' }], token('--duration-pop'), 180));
    el.querySelectorAll('[aria-current]').forEach((s) => play(s, [{ backgroundColor: 'transparent' }], token('--duration-medium')));
  }
}

// ---- The hovered agent's Roxie turns to look at the pointer (pointerLook in ui.js) ----
const [lookAt, stopLooking] = pointerLook('.pin, .agent-row');

// In the icon rail (html[data-rail], app.css) names and messages are hidden; the hover box (.peek) shows them there.
const inRail = () => document.documentElement.hasAttribute('data-rail');

// The agent's latest message in its chat, one line, like a messaging app. A new agent with no messages yet shows its status instead.
const lastSaid = (agent, msgs = []) => {
  const m = msgs.findLast((x) => x.from && x.from !== 'me' && x.text);
  return m ? html`<span class="side-preview">${plain(m.text)}</span>` : html`<${StatusLine} agent=${agent} msgs=${msgs} />`;
};

// A room's last message with who said it ("Brief: …", "You: …").
const roomSaid = (msgs = [], agents) => {
  const m = msgs.findLast((x) => x.from && x.text);
  return m && html`<span class="side-preview">${m.from === 'me' ? 'You' : senderOf(m.from, agents).name}: ${plain(m.text)}</span>`;
};

// agents: all of them, deleted ones too, so a room's last message keeps its sender's name.
export function Sidebar({ agents, items, threads, rooms, view, hasKey, actions }) {
  const on = (kind, id) => view.kind === kind && view.id === id;
  const pinned = agents.filter((a) => a.pinned).sort((a, b) => a.pinned - b.pinned);
  const rest = agents.filter((a) => !a.pinned && !a.deleted);
  const waits = (id) => items.filter((i) => !id || i.agent === id).length; // no id: every agent's
  const go = (next) => () => { hidePeek(); actions.open(next); };

  const scroll = useRef(null);
  const gear = useRef(null);
  const shot = useRef({ key: null, rects: null });
  const layoutKey = [pinned, rest, rooms].map((list) => list.map((x) => x.id).join()).join('|');
  // Read the old layout here, during render: the DOM has not been patched yet. Only list changes trigger it.
  if (shot.current.key !== null && shot.current.key !== layoutKey && scroll.current) shot.current.rects = rects(scroll.current);
  shot.current.key = layoutKey;
  useLayoutEffect(() => {
    if (shot.current.rects) { flip(scroll.current, shot.current.rects); shot.current.rects = null; }
  }, [layoutKey]);

  // The hover box with the latest message: on pinned tiles, which have no room for it, and on every agent and room in the
  // icon rail. It waits 400ms like the app's tips (.tip); while it's open, the next tile's shows at once.
  const [peek, setPeek] = useState(null); // { kind, id, x, y }
  const [rail, setRail] = useState(inRail); // refreshed on hover and focus: there the box replaces the rows' `title`
  const box = usePresence(false, '--duration-pop-out');
  const peekWait = useRef();
  const hidePeek = () => { clearTimeout(peekWait.current); box.hide(); };
  const peekOn = (kind, item) => {
    const enter = (e) => {
      const el = e.currentTarget, narrow = inRail();
      setRail(narrow);
      if (pop.open || !(narrow || item.pinned)) return;
      const open = () => {
        const r = el.getBoundingClientRect(); // read now: the list may have scrolled during the wait
        setPeek({ kind, id: item.id, x: r.right + 10, y: r.top + r.height / 2 });
        box.show();
      };
      clearTimeout(peekWait.current);
      if (box.open) open(); else peekWait.current = setTimeout(open, token('--delay-tip'));
    };
    return { onPointerEnter: enter, onPointerLeave: hidePeek, onBlur: hidePeek,
      onFocus: (e) => { if (e.currentTarget.matches(':focus-visible')) enter(e); } };
  };
  const peeked = peek && (peek.kind === 'room' ? rooms : [...pinned, ...rest]).find((x) => x.id === peek.id);

  // Agents and rooms share one menu and one delete confirmation. `kind` is 'agent' or 'room'.
  const [menu, setMenu] = useState(null); // { kind, item, x, y, kb, from, trigger }
  const [doomed, setDoomed] = useState(null); // { kind, item } waiting on the delete confirmation
  const pop = usePresence(false, '--duration-menu-out');
  const openMenu = (kind, item) => (e) => {
    e.preventDefault();
    hidePeek();
    const r = e.currentTarget.getBoundingClientRect();
    // The keyboard menu key has no pointer position: anchor to the row instead.
    const kb = !(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
    setMenu({ kind, item, from: e.currentTarget, kb, x: kb ? r.left + 12 : e.clientX, y: kb ? r.bottom - 4 : e.clientY, n: (menu?.n || 0) + 1 });
    pop.show();
  };
  // The + menu hangs under its button, not at the pointer. A second click on the button closes it.
  const openFrom = (kind, name) => (e) => {
    const trigger = e.currentTarget, r = trigger.getBoundingClientRect(), at = document.activeElement;
    if (pop.open && !pop.closing && menu.trigger === trigger) return closeMenu(true);
    hidePeek();
    setMenu({ kind, item: { name }, from: at.closest('[role="menu"]') ? menu.from : at, trigger, kb: e.detail === 0, x: r.left, y: r.bottom + 6, n: (menu?.n || 0) + 1 });
    pop.show();
  };
  // Ctrl N presses +. A press without a pointer opens the menu with New agent highlighted, and a second one closes it.
  const plus = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'n') return;
      e.preventDefault(); // the browser's new window, even when ours does nothing: over any dialog
      if (!e.repeat && !document.querySelector('dialog[open]')) plus.current.click();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  // Focus moves to the gear first, so it returns there when Settings closes: by then the note may be gone.
  const addKey = () => { gear.current.focus(); actions.addKey(); };
  const expand = () => { gear.current.focus(); expandSidebar(); }; // the button goes away with the rail, so focus moves first here too
  const closeMenu = (refocus) => { pop.hide(); if (refocus === true) menu.from.focus(); };
  // Act first, then fade the menu out, so nothing waits on the exit.
  const pick = (fn) => () => { fn(); pop.hide(); };
  const rowOf = (kind, id) => scroll.current?.querySelector(kind === 'room'
    ? `[data-flip="room-${id}"] button` : `[data-flip="pin-${id}"] button, [data-flip="row-${id}"] button`);
  // The row leaves first, then the list closes the gap (flip above).
  const remove = ({ kind, item }) => {
    const block = rowOf(kind, item.id)?.closest('li');
    const done = () => {
      (kind === 'room' ? actions.removeRoom : actions.remove)(item.id);
      scroll.current?.querySelector('[data-flip="activity"]').focus();
    };
    if (!block) return done();
    block.style.pointerEvents = 'none';
    block.animate([{ opacity: 0, transform: still() ? 'none' : 'scale(0.96)' }], { duration: 160, easing: EASE, fill: 'forwards' }).finished.then(done, done);
  };
  const menuItems = ({ kind, item: a }) => {
    if (kind === 'new') return [
      { label: 'New agent', icon: 'bot', run: pick(actions.newAgent) },
      { label: 'New room', icon: 'messages-square', run: pick(actions.createRoom) }, // the rooms' own mark (RoomMark)
    ];
    if (kind === 'room') return [
      { label: 'Edit room', icon: 'pencil', run: pick(() => actions.editRoom(a)) },
      'sep',
      { label: 'Delete room', icon: 'trash-2', danger: true, run: pick(() => setDoomed({ kind, item: a })) },
    ];
    const full = !a.pinned && pinned.length >= MAX_PINS;
    return [
      { label: a.pinned ? 'Unpin' : 'Pin', icon: a.pinned ? 'pin-off' : 'pin', disabled: full, hint: full && `${MAX_PINS} max`,
        run: pick(() => { actions.togglePin(a.id); requestAnimationFrame(() => rowOf(kind, a.id)?.focus()); }) },
      { label: 'Edit agent', icon: 'pencil', run: pick(() => actions.edit(a)) },
      'sep',
      { label: 'Delete agent', icon: 'trash-2', danger: true, run: pick(() => setDoomed({ kind, item: a })) },
    ];
  };

  return html`
    <nav class="sidebar" aria-label="Rooms and agents">
      <div class="side-top">
        <button ref=${gear} class="btn pill side-round has-tip" onClick=${actions.openSettings} aria-label="Settings" aria-haspopup="dialog">
          <${Icon} name="settings" size=${16} /><span class="tip" aria-hidden="true">Settings</span>
        </button>
        <button class="btn pill side-round has-tip" onClick=${actions.openPalette} aria-label="Search or jump to" aria-keyshortcuts=${isMac ? 'Meta+K' : 'Control+K'}>
          <${Icon} name="magnifier" size=${16} /><span class="tip" aria-hidden="true">Search</span>
        </button>
        <button ref=${plus} class="btn pill side-round has-tip" onClick=${openFrom('new', 'New')} aria-label="New" aria-keyshortcuts="Control+N" aria-haspopup="menu" aria-expanded=${!!(pop.open && menu?.kind === 'new')}>
          <${Icon} name="plus" size=${18} /><span class="tip" aria-hidden="true">New</span>
        </button>
      </div>

      <div class="side-scroll" ref=${scroll} onScroll=${box.hide} onPointerMove=${lookAt} onPointerLeave=${stopLooking}>
        ${pinned.length > 0 && html`
          <ul class="pinned" role="list" aria-label="Pinned agents" style=${{ '--n': pinned.length }}>
            ${pinned.map((a) => html`
              <li key=${a.id} data-flip=${'pin-' + a.id}>
                <button class="pin" data-tint=${a.tint} aria-current=${on('agent', a.id) ? 'page' : null} ...${peekOn('agent', a)}
                  onClick=${go({ kind: 'agent', id: a.id })} onContextMenu=${openMenu('agent', a)}>
                  <span class="pin-avatar" data-flip=${'avatar-' + a.id}><${Avatar} agent=${a} size=${48} /><${StatusDot} status=${headerStatus(a, threads[a.id]).state} /><${Count} n=${waits(a.id)} /></span>
                  <span class="pin-name flip-fade">${a.name}</span>
                  <span class="sr-only">, ${headerStatus(a, threads[a.id]).text}, ${lastSaid(a, threads[a.id])}</span>
                </button>
              </li>`)}
          </ul>`}

        <button class="side-row" data-flip="activity" aria-current=${view.kind === 'activity' ? 'page' : null} title="Activity" onClick=${go({ kind: 'activity' })}>
          <span class="side-icon"><${Icon} name="activity" /></span>
          <span class="side-name">Activity</span>
          <${Count} n=${waits()} />
        </button>
        <button class="side-row" data-flip="manager" aria-current=${view.kind === 'manager' ? 'page' : null} title="Manage agents" onClick=${go({ kind: 'manager' })}>
          <span class="side-icon"><${Icon} name="settings-2" /></span>
          <span class="side-name">Manage agents</span>
        </button>

        <div class="side-head" data-flip="rooms-head">
          <h2>Rooms</h2>
        </div>
        <ul role="list">
          ${rooms.map((r) => html`
            <li key=${r.id} data-flip=${'room-' + r.id}>
              <button class="side-row room-row" aria-current=${on('room', r.id) ? 'page' : null} title=${rail ? null : r.name} ...${peekOn('room', r)}
                onClick=${go({ kind: 'room', id: r.id })} onContextMenu=${openMenu('room', r)}>
                <${RoomMark} />
                <span class="side-text">
                  <span class="side-name">${r.name}</span>
                  ${roomSaid(threads['room:' + r.id], agents)}
                </span>
              </button>
            </li>`)}
        </ul>

        <div class="side-head" data-flip="agents-head">
          <h2>Agents</h2>
        </div>
        <ul role="list">
          ${rest.map((a) => html`
            <li key=${a.id} data-flip=${'row-' + a.id}>
              <button class="side-row agent-row" aria-current=${on('agent', a.id) ? 'page' : null} title=${rail ? null : `${a.name} · ${headerStatus(a, threads[a.id]).text}`} ...${peekOn('agent', a)}
                onClick=${go({ kind: 'agent', id: a.id })} onContextMenu=${openMenu('agent', a)}>
                <span class="row-avatar" data-flip=${'avatar-' + a.id}><${Avatar} agent=${a} size=${32} /><${StatusDot} status=${headerStatus(a, threads[a.id]).state} /></span>
                <span class="side-text flip-fade">
                  <span class="side-name">${a.name}</span>
                  ${rail && html`<span class="sr-only">, ${headerStatus(a, threads[a.id]).text}, </span>`}
                  ${lastSaid(a, threads[a.id])}
                </span>
                <${Count} n=${waits(a.id)} />
              </button>
            </li>`)}
        </ul>
      </div>

      <button class="notice key-note has-tip" data-on=${!hasKey} onClick=${addKey} aria-haspopup="dialog">
        <${Icon} name="circle-alert" size=${16} />
        <span class="key-text">No API key configured<span class="key-hint">Add one in Settings → API key</span></span>
        <span class="tip" aria-hidden="true">No API key configured</span>
      </button>
      <button class="icon-btn side-expand has-tip" onClick=${expand} aria-label="Expand sidebar">
        <${Icon} name="panel-left" size=${18} /><span class="tip" aria-hidden="true">Expand sidebar</span>
      </button>

      ${box.open && peeked && html`
        <div class="peek" aria-hidden="true" data-closing=${box.closing || null} style=${{ left: peek.x + 'px', top: peek.y + 'px' }}>
          <div class="peek-head">
            ${peek.kind === 'room' ? html`<${Icon} name="messages-square" size=${20} />` : html`<${Avatar} agent=${peeked} size=${20} />`}
            <span>${peeked.name}</span>
          </div>
          ${peek.kind === 'room' ? roomSaid(threads['room:' + peeked.id], agents) : lastSaid(peeked, threads[peeked.id])}
        </div>`}
      ${pop.open && menu && html`<${ContextMenu} key=${menu.n} x=${menu.x} y=${menu.y} kb=${menu.kb} trigger=${menu.trigger} label=${menu.item.name}
        items=${menuItems(menu)} closing=${pop.closing} onClose=${closeMenu} />`}
      ${doomed && html`<${ConfirmDelete} kind=${doomed.kind} name=${doomed.item.name}
        onConfirm=${() => { setDoomed(null); remove(doomed); }}
        onClose=${() => { setDoomed(null); requestAnimationFrame(() => rowOf(doomed.kind, doomed.item.id)?.focus()); }} />`}
    </nav>`;
}
