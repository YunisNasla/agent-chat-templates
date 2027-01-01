import { html } from 'htm/preact';
import { Avatar, cap, formatTime, scheduleLabel } from '../ui.js';
import { AGENT_ICONS, tintName } from '../agent-icons.js';
import { M365, SOURCES, modelOptions, M365_ACCESS, FOLDER_ACCESS, FREQUENCIES } from '../data.js';
import { fieldsOf } from './AgentSheet.js';

// The words for a stored value. One the app doesn't know shows as it is, so the card never hides what Approve would set.
const words = (options, value) => options.find(([v]) => v === value)?.[1] ?? value;
export const count = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`;

function sourcesText({ m365, sources }) {
  const at = (id) => M365.findIndex((m) => m.id === id); // the card's order, however the proposal lists them
  const services = Object.entries(m365).sort(([x], [y]) => at(x) - at(y))
    .map(([id, access]) => `${M365[at(id)]?.name ?? id} (${words(M365_ACCESS, access).toLowerCase()})`);
  const others = sources.map((id) => SOURCES.find((s) => s.id === id)?.name ?? id).sort();
  return [...(services.length ? [`Microsoft 365: ${services.join(', ')}`] : []), ...others].join('; ') || 'None';
}

function scheduleText(a) {
  if (!a.auto) return 'Off';
  return [words(FREQUENCIES, a.every), a.days.length ? scheduleLabel(a) : 'no days picked', `${formatTime(a.from)} – ${formatTime(a.until)}`,
    `missed run ${a.catchUp ? 'catches up' : 'skipped'}`].join('; ');
}

// Every setting on an approval card, in order, as [label, text]. a: fieldsOf's result. Only Scheduled task may be '': it hides when empty.
export const settingRows = (a, defaultModel) => [
  ['Name', a.name || 'None'],
  ['Avatar', `${AGENT_ICONS.find((i) => i.id === a.icon)?.label ?? a.icon}; ${cap(tintName(a.tint))}`],
  ['Description', a.description || 'None'],
  ['Instructions', a.instructions || 'None'],
  ['Custom skills', !a.skills ? 'Off' : a.skillsFolder ? `On: ${a.skillsFolder}` : 'On'],
  ['Model', words(modelOptions(defaultModel), a.model)],
  ['Long tasks', a.compact ? `On; trigger ${a.compactAt.toLocaleString('en-US')} tokens; summary ${a.summaryTokens.toLocaleString('en-US')} tokens` : 'Off'],
  ['Data sources', sourcesText(a)],
  ['Folders', a.folders.map((f) => `${f.path} (${words(FOLDER_ACCESS, f.access).toLowerCase()})`).join('\n') || 'None'],
  ['New files', words([['allow', 'Allowed'], ['ask', 'Ask first']], a.newFiles)],
  ['Existing files', words([['ask', 'Ask first'], ['allow', 'Apply with a backup']], a.existingFiles)],
  ['Schedule', scheduleText(a)],
  ['Scheduled task', a.task],
  ['Alerts', a.notify ? words([['all', 'Info and above'], ['action', 'Action needed and above'], ['urgent', 'Urgent and above']], a.notifyLevel) : 'Off'],
  ['Memory', a.memory ? 'On' : 'Off'],
  ['Limits', `${count(a.maxCalls, 'tool call')}; ${count(a.maxMinutes, 'minute')}`],
];

// What each switch hides on the card while it's off.
const HIDDEN = { skills: ['skillsFolder'], compact: ['compactAt', 'summaryTokens'], auto: ['days', 'every', 'from', 'until', 'catchUp'], notify: ['notifyLevel'] };

// What Approve saves: the agent with the proposed fields over it. A proposal can't change what the card doesn't show: pinning, or the details of a setting that's off.
export function proposed(agent, to) {
  const own = fieldsOf(agent ?? {}), v = { ...fieldsOf({ ...own, ...to }), pinned: own.pinned };
  for (const k in HIDDEN) if (!v[k]) for (const part of HIDDEN[k]) v[part] = own[part];
  return v;
}

// Only what differs from the agent, so approving later can't undo an unrelated edit made meanwhile. A new agent keeps every field.
export function changedFields(agent, values) {
  const own = fieldsOf(agent ?? {});
  return Object.fromEntries(Object.entries(proposed(agent, values)).filter(([k, v]) => !agent || JSON.stringify(v) !== JSON.stringify(own[k])));
}

const Value = ({ side, label, text, agent }) => html`
  <dd>${side && html`<span class="sr-only">${side}: </span>`}${label === 'Avatar' && html`<${Avatar} agent=${agent} size=${24} />`}${text || 'None'}</dd>`;

// rows: [label, updated text, current text]. was: the agent now; none for a new agent, which gets one column.
const Settings = ({ rows, was, now, changed }) => html`
  <dl class="setting-list" data-update=${!!was || null}>
    ${rows.map(([label, text, old]) => html`
      <div key=${label} data-changed=${changed || null}>
        <dt>${label}${changed && html`<span class="sr-only"> Changed</span>`}</dt>
        ${was && html`<dt aria-hidden="true">${label}</dt>`}
        ${was && html`<${Value} side="Current" label=${label} text=${old} agent=${was} />`}
        <${Value} side=${was && 'Updated'} label=${label} text=${text} agent=${now} />
      </div>`)}
  </dl>`;
const Heads = () => html`<div class="setting-heads" aria-hidden="true"><span>Current</span><span>Updated</span></div>`;

// The card's words, body and fold for an approval that carries a change: { agent: id, or null for a new one, to: the changed fields }.
// Current follows the live agent until you answer; `before` is what it was then.
// edited: you changed the proposal, so the manager's summary may no longer be true and is written again here.
export function agentChange({ change, before, state, edited, meta }, agents, defaultModel) {
  const live = agents.find((a) => a.id === change.agent);
  // Gone once you answer. A failed card keeps it: nothing was saved, and Edit is how you fix it.
  const canEdit = state !== 'approved' && state !== 'denied' && (!change.agent || (!!live && !live.deleted));
  const summary = (text) => (edited ? cap([text, 'edited by you'].filter(Boolean).join(' · ')) : meta);
  const was = change.agent && fieldsOf(before ?? live ?? {});
  const now = proposed(was, change.to);
  const old = was && settingRows(was, defaultModel);
  const rows = settingRows(now, defaultModel).map(([label, text], i) => [label, text, old?.[i][1]]).filter(([, text, current]) => text || current);
  if (!was) return { title: `New Agent: ${now.name}`, meta: summary(now.description.replace(/\.$/, '')), canEdit, done: 'Created', notDone: 'Not created', body: html`<${Settings} rows=${rows} now=${now} />` };
  const changed = rows.filter(([, text, current]) => text !== current), same = rows.filter(([, text, current]) => text === current);
  return {
    title: `Agent update: ${was.name}`, meta: summary(changed.length ? new Intl.ListFormat('en').format(changed.map(([label]) => label)) : 'No changes'), canEdit, done: 'Updated', notDone: 'No changes made', foldLabel: 'All settings',
    body: changed.length ? html`<${Heads} /><${Settings} rows=${changed} was=${was} now=${now} changed />`
      : html`<p class="setting-none">This agent already has these settings.</p>`,
    fold: same.length > 0 && html`${!changed.length && html`<${Heads} />`}<${Settings} rows=${same} was=${was} now=${now} />`,
  };
}
