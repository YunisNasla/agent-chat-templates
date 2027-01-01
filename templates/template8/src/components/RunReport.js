import { html } from 'htm/preact';
import { Icon, LEVELS, levelOf, clock } from '../ui.js';

const ORDER = Object.keys(LEVELS); // worst first
export const byLevel = (list = []) => list.toSorted((a, b) => ORDER.indexOf(levelOf(a)) - ORDER.indexOf(levelOf(b)));

// The service sends a url only for a source it has verified. Agent text can hold anything, so only https becomes a link.
export const isLink = (url) => URL.canParse(url) && new URL(url).protocol === 'https:';

function Source({ label, url }) {
  if (!isLink(url)) return label;
  return html`<a href=${url} target="_blank" rel="noreferrer" title=${url}>${label}<${Icon} name="external-link" size=${12} /><span class="sr-only"> (opens in your browser)</span></a>`;
}

// What you need to do, a line each.
const Actions = ({ list }) => html`<ul class="finding-actions" role="list">${list.map((a) => html`<li><span><${Icon} name="arrow-right" size=${14} /></span>${a}</li>`)}</ul>`;

function Finding({ f }) {
  const { label, icon, tone } = LEVELS[levelOf(f)];
  return html`
    <li class="finding">
      <div class="finding-head">
        <span class="finding-level" data-tone=${tone}><${Icon} name=${icon} size=${14} />${label}</span>
        <h4>${f.title}</h4>
        ${f.changed && html`<span class="finding-changed" title="Reported before. The agent noticed a change since then.">Changed</span>`}
      </div>
      ${f.text && html`<p>${f.text}</p>`}
      ${f.actions?.length ? html`<${Actions} list=${f.actions} />` : html`<p class="muted">No action needed</p>`}
      ${f.sources?.length > 0 && html`<p class="finding-sources">Sources: ${f.sources.map((s, i) => html`${i > 0 && ', '}<${Source} ...${s} />`)}</p>`}
    </li>`;
}

// How much needs you, before you read on: "2 Action needed  1 Info". One finding shows its own level right below, so it gets none.
function Tally({ findings }) {
  if (findings.length < 2) return null;
  return html`<ul class="report-tally" role="list">${ORDER.map((level) => {
    const { label, icon, tone } = LEVELS[level], n = findings.filter((f) => levelOf(f) === level).length;
    return n > 0 && html`<li class="finding-level" data-tone=${tone}><${Icon} name=${icon} size=${14} />${n} ${label}</li>`;
  })}</ul>`;
}

// What a finished or failed run came to. Until then, and if it's stopped, the tool calls line stands for it (ToolCalls.js). m: a message with run (data.js); its text is the report's title.
export function RunReport({ m }) {
  const label = (m.error ? 'Run failed' : 'Run report') + (m.run.scheduled ? ' · Scheduled' : '');
  const findings = byLevel(m.run.findings), open = byLevel(m.run.open);
  return html`
    <section class="result-card report" data-state=${m.error ? 'failed' : 'done'} aria-label=${`${label}: ${m.text}`}>
      <div class="card-top">
        <p class="card-label"><${Icon} name="file-text" />${label}</p>
        <time>${clock(m.at)}</time>
      </div>
      <div class="report-body">
        <h3>${m.text}</h3>
        <${Tally} findings=${findings} />
        ${m.error && html`<p role="alert">${m.error}</p>${m.actions?.length > 0 && html`<${Actions} list=${m.actions} />`}`}
        ${findings.length > 0 ? html`<ul role="list">${findings.map((f) => html`<${Finding} f=${f} />`)}</ul>`
          : !m.error && html`<p class="card-done"><${Icon} name="check" size=${14} />Nothing new to report</p>`}
        ${open.length > 0 && html`
          <div class="still-open">
            <h4>Still open <span>(reported before)</span></h4>
            <ul role="list">${open.map((o) => {
              const level = LEVELS[levelOf(o)];
              return html`<li><span data-tone=${level.tone} title=${level.label}><${Icon} name=${level.icon} /><span class="sr-only">${level.label}: </span></span>${o.title}</li>`;
            })}</ul>
          </div>`}
      </div>
    </section>`;
}
