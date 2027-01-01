import { html } from 'htm/preact';
import { Icon, StatusDot, LEVELS, levelOf, held, clock } from '../ui.js';

const LABEL = { running: 'Run in progress', waiting: 'Waiting for your approval', stopped: 'Run stopped', failed: 'Run failed', done: 'Run report' };
export const runState = (m) => (held(m) ? 'waiting' : m.live ? 'running' : m.stopped ? 'stopped' : m.error ? 'failed' : 'done');

const ORDER = Object.keys(LEVELS); // worst first
export const byLevel = (list = []) => list.toSorted((a, b) => ORDER.indexOf(levelOf(a)) - ORDER.indexOf(levelOf(b)));

// The service sends a url only for a source it has verified. Agent text can hold anything, so only https becomes a link.
export const isLink = (url) => URL.canParse(url) && new URL(url).protocol === 'https:';

function Source({ label, url }) {
  if (!isLink(url)) return label;
  return html`<a href=${url} target="_blank" rel="noreferrer" title=${url}>${label}<${Icon} name="external-link" size=${12} /><span class="sr-only"> (opens in your browser)</span></a>`;
}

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
      ${f.actions?.length ? html`<ul class="finding-actions" role="list">${f.actions.map((a) => html`<li><span><${Icon} name="arrow-right" size=${14} /></span>${a}</li>`)}</ul>` : html`<p class="muted">No action needed</p>`}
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

// What a run came to, in one card that is there from its start. m: a message with run (data.js); its text is the report's title.
// onRunAgain: for a failed run; left out while the agent is running.
export function RunReport({ m, onRunAgain }) {
  const state = runState(m), label = LABEL[state] + (m.run.scheduled ? ' · Scheduled' : '');
  const dot = { running: 'running', waiting: 'awaiting' }[state]; // only while the run is on
  const findings = byLevel(m.run.findings), open = byLevel(m.run.open);
  return html`
    <section class="result-card report" data-state=${state} aria-label=${m.text ? `${label}: ${m.text}` : label}>
      <div class="card-top">
        <div aria-live="polite"><p class="card-label" key=${label}>${dot ? html`<${StatusDot} status=${dot} />` : html`<${Icon} name="file-text" />`}${label}</p></div>
        <time>${dot && 'Started '}${clock(m.at)}</time>
      </div>
      <div class="report-body" key=${dot ? 'on' : state}>
        ${dot ? html`<p class="run-note muted" key=${state}>${state === 'waiting' ? 'The run continues once you answer below.' : 'The report shows here when it\'s done.'}</p>`
          : state === 'stopped' ? html`<p class="muted">Stopped before it finished, so there's no report.</p>`
          : html`
            <h3>${m.text}</h3>
            <${Tally} findings=${findings} />
            ${state === 'failed' && html`<div class="notice" role="alert"><${Icon} name="circle-alert" /><p>${m.error}</p>
              ${onRunAgain && html`<button class="btn secondary small" onClick=${onRunAgain}>Run again</button>`}</div>`}
            ${findings.length > 0 ? html`<ul role="list">${findings.map((f) => html`<${Finding} f=${f} />`)}</ul>`
              : state === 'done' && html`<p class="card-done"><${Icon} name="check" size=${14} />Nothing new to report</p>`}
            ${open.length > 0 && html`
              <div class="still-open">
                <h4>Still open <span>(reported before)</span></h4>
                <ul role="list">${open.map((o) => {
                  const level = LEVELS[levelOf(o)];
                  return html`<li><span data-tone=${level.tone} title=${level.label}><${Icon} name=${level.icon} /><span class="sr-only">${level.label}: </span></span>${o.title}</li>`;
                })}</ul>
              </div>`}`}
      </div>
    </section>`;
}
