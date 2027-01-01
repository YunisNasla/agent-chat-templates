import { html } from 'htm/preact';
import { useState, useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { Icon, usePresence } from '../ui.js';

const PANES = ['.main', '.details', '.sidebar']; // in counting order
const HIDDEN = '[inert], [aria-hidden="true"], svg, textarea';

// Every place the query shows under root, as Ranges in reading order. The text is read as one string, so a match can cross
// a mention or a bold word; a \0 between blocks keeps it from running out of one paragraph into the next.
export function findIn(root, query) {
  if (!query.trim()) return [];
  const nodes = []; // { node, at: where its text starts in all, cut: the "…" line it sits in }
  let all = '';
  const read = (el, cut) => {
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) { nodes.push({ node, at: all.length, cut }); all += node.data; continue; }
      if (node.nodeType !== Node.ELEMENT_NODE || node.matches(HIDDEN)) continue;
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.clipPath !== 'none') continue; // clip-path: text only for screen readers (.sr-only, the icon rail's names)
      const gap = s.display === 'inline' ? '' : '\0';
      all += gap;
      read(node, s.textOverflow === 'ellipsis' ? node : cut);
      all += gap;
    }
  };
  read(root, null);

  let i = 0; // matches come in order, so this only moves forward
  const holding = (pos) => { while (nodes[i + 1]?.at <= pos) i++; return nodes[i]; };
  // On the text as it is, not lowercased: that can change its length and shift every position after it.
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'giu');
  return [...all.matchAll(pattern)].map((m) => {
    const end = m.index + m[0].length, a = holding(m.index), b = holding(end - 1), range = new Range();
    range.setStart(a.node, m.index - a.at);
    range.setEnd(b.node, end - b.at);
    return { range, cut: a.cut };
  }).filter(({ range, cut }) => {
    if (!cut) return true;
    const r = range.getBoundingClientRect(), box = cut.getBoundingClientRect();
    return r.right <= box.right + 1 && r.bottom <= box.bottom + 1; // 1px: rounding
  }).map(({ range }) => range);
}

// The first match in view in the chat, else the nearest above it (a chat opens at its end), else the first anywhere.
function nearest(list) {
  const main = document.querySelector('.main'), top = main.getBoundingClientRect().top + 66; // 66 = --toolbar-height
  const inChat = list.filter((r) => main.contains(r.startContainer));
  return inChat.find((r) => r.getBoundingClientRect().bottom > top) ?? inChat.at(-1) ?? list[0];
}

// Centres a match in every box it has scrolled out of: the chat, and a tool call's raw output inside it. Instant, since Enter repeats.
function reveal(range) {
  const from = range.startContainer.parentElement;
  if (from.closest('.toolbar')) return; // it stays put over the chat
  for (let el = from; el; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    const r = range.getBoundingClientRect(), box = el.getBoundingClientRect();
    // 120 = the chat header and this bar; 40 = the message box's fade.
    if (r.top < box.top + 120 || r.bottom > box.bottom - 40) el.scrollBy({ top: r.top - box.top - el.clientHeight / 2, behavior: 'instant' });
  }
}

// Tints text without touching the page's elements (::highlight in app.css). Without browser support the bar still counts and jumps.
function paint(name, list) {
  if (!CSS.highlights) return;
  const h = new Highlight();
  list.forEach((r) => h.add(r));
  CSS.highlights.set(name, h);
}

// Ctrl F: finds words in the chat, Details and the sidebar. Always mounted, so it keeps the last search.
export function FindBar() {
  const pop = usePresence(false, 100); // 100ms = .menu[data-closing] in app.css
  const on = pop.open && !pop.closing;
  const bar = useRef(null), input = useRef(null);
  const from = useRef(null); // what had focus before the bar
  const found = useRef([]), current = useRef(null); // Ranges
  const [q, setQ] = useState('');
  const [count, setCount] = useState({ at: 0, of: 0 });

  const focus = () => { input.current?.focus(); input.current?.select(); };
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'f') return;
      e.preventDefault(); // the browser's own find, even when ours does nothing: over any dialog
      if (document.querySelector('dialog[open]')) return;
      if (!bar.current?.contains(document.activeElement)) from.current = document.activeElement;
      pop.show();
      focus(); // already open: back to the box
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useLayoutEffect(() => { if (on) focus(); }, [on]);

  const close = () => {
    pop.hide();
    if (!bar.current.contains(document.activeElement)) return;
    document.activeElement.blur(); // for when nothing had focus before
    from.current?.focus({ preventScroll: true });
  };
  const select = (range) => {
    current.current = range;
    paint('find-current', range ? [range] : []);
    setCount({ at: found.current.indexOf(range) + 1, of: found.current.length });
  };
  const step = (by) => {
    const list = found.current;
    if (!list.length) return;
    select(list[(list.indexOf(current.current) + by + list.length) % list.length]);
    reveal(current.current);
  };

  useLayoutEffect(() => {
    if (!on) return;
    const search = () => {
      const list = PANES.flatMap((p) => { const el = document.querySelector(p); return el ? findIn(el, q) : []; });
      const was = current.current;
      found.current = list;
      paint('find', list);
      select(list.find((r) => r.startContainer === was?.startContainer && r.startOffset === was.startOffset) ?? nearest(list));
    };
    search();
    if (current.current) reveal(current.current);
    // New messages, another chat, a card opened: search again, but leave the scrolling to the reader.
    // shortcut: resizing doesn't search again, so a match at the cut-off end of a line can be off by one until the next change; add a ResizeObserver if it shows.
    const watch = new MutationObserver((changes) => { if (!changes.every((c) => bar.current?.contains(c.target))) search(); });
    watch.observe(document.querySelector('.app'), { subtree: true, childList: true, characterData: true, attributeFilter: ['inert'] });
    return () => { watch.disconnect(); CSS.highlights?.delete('find'); CSS.highlights?.delete('find-current'); };
  }, [on, q]);

  if (!pop.open) return null;
  const button = (label, icon, onClick, disabled) => html`
    <button type="button" class="icon-btn small has-tip" aria-label=${label} disabled=${disabled} onClick=${onClick}>
      <${Icon} name=${icon} /><span class="tip" aria-hidden="true">${label}</span>
    </button>`;
  return html`
    <div class="menu find" ref=${bar} role="search" aria-label="Find in this window" data-closing=${pop.closing || null}
      onMouseDown=${(e) => { if (e.target !== input.current) e.preventDefault(); /* the box keeps focus */ }}
      onKeyDown=${(e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); close(); } }}>
      <${Icon} name="search" />
      <input ref=${input} value=${q} placeholder="Find" aria-label="Find" autocomplete="off" spellcheck=${false}
        onInput=${(e) => setQ(e.currentTarget.value)}
        onKeyDown=${(e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); step(e.shiftKey ? -1 : 1); } }} />
      <span class="find-count" aria-live="polite">${q.trim() && (count.of ? `${count.at} of ${count.of}` : 'No matches')}</span>
      ${button('Previous match', 'chevron-up', () => step(-1), !count.of)}
      ${button('Next match', 'chevron-down', () => step(1), !count.of)}
      ${button('Close', 'x', close)}
    </div>`;
}
