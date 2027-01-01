import { html } from 'htm/preact';

const HEADING = /^#{1,6}\s+(.+)/, BULLET = /^\s*[-*•]\s+(.+)/, NUMBER = /^\s*(\d{1,3})[.)]\s+(.+)/;
const BOLD = /\*\*(?=\S)(.+?)(?<=\S)\*\*/, MENTION = /(@\w+(?:-\w+)*)/;

// A message's text as blocks, in reading order: { kind: 'p' | 'h', text } or { kind: 'ul' | 'ol', items: [{ text, n }] }.
// n: the number as written, so steps keep counting after something between them.
// shortcut: a nested bullet shows at the same level as the rest; nest the items if agents start to send deep lists.
export function blocks(text) {
  const out = [];
  let open = false; // no blank line since the last block, so a plain line carries on from it
  const item = (kind, it) => { if (out.at(-1)?.kind === kind) out.at(-1).items.push(it); else out.push({ kind, items: [it] }); };
  for (const line of text.split(/\r?\n/)) {
    const last = out.at(-1);
    let m;
    if (!line.trim()) { open = false; continue; }
    if ((m = line.match(HEADING))) { out.push({ kind: 'h', text: m[1] }); open = false; continue; }
    if ((m = line.match(BULLET))) item('ul', { text: m[1] });
    else if ((m = line.match(NUMBER))) item('ol', { text: m[2], n: Number(m[1]) });
    else if (open && last.items && /^\s{2,}/.test(line)) last.items.at(-1).text += '\n' + line.trim();
    else if (open && last.kind === 'p') last.text += '\n' + line;
    else out.push({ kind: 'p', text: line });
    open = true;
  }
  return out;
}

// split() with one group gives plain, match, plain, match, …
const mentions = (text) => text.split(MENTION).map((part, i) => (i % 2 ? html`<span class="mention">${part}</span>` : part));
const inline = (text) => text.split(BOLD).map((part, i) => (i % 2 ? html`<strong>${mentions(part)}</strong>` : mentions(part)));

// Headings, paragraphs, bullets, numbered steps, bold and @mentions, each drawn as its own element. Never render agent output as HTML.
export const Text = ({ text }) => html`<div class="msg-text">${blocks(text).map(({ kind, text: t, items }) =>
  kind === 'h' ? html`<h3>${inline(t)}</h3>`
    : kind === 'p' ? html`<p>${inline(t)}</p>`
    : kind === 'ul' ? html`<ul>${items.map((it) => html`<li>${inline(it.text)}</li>`)}</ul>`
    : html`<ol>${items.map((it) => html`<li value=${it.n}>${inline(it.text)}</li>`)}</ol>`)}</div>`;

// The same text on one line, for previews: no heading or bold marks.
export const plain = (text) => text.replace(/^#{1,6}\s+/gm, '').replace(new RegExp(BOLD.source, 'g'), '$1');
