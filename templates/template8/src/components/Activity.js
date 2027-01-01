import { html } from 'htm/preact';
import { Avatar, dayName, clock, cap } from '../ui.js';

const dayOf = (i) => cap(dayName(i.at, 'long'));

// items: what waits on you, newest first (waiting in ui.js).
export function Activity({ agents, items, actions }) {
  const days = [...new Set(items.map(dayOf))];
  return html`
    <div class="conversation">
      <div class="thread">
        <div class="activity">
          <div class="page-head"><h1>Activity</h1><p class="description">What's waiting on you</p></div>
          ${items.length === 0 && html`
            <div class="empty"><h2>You're all caught up</h2><p>When an agent needs your approval, or a run finds something new, it shows up here and in a desktop notification.</p></div>`}
          ${days.map((day) => html`
            <section key=${day} aria-label=${day}>
              <h2 class="group-title">${day}</h2>
              <ul class="group" role="list">
                ${items.filter((i) => dayOf(i) === day).map((i) => {
                  const a = agents.find((x) => x.id === i.agent);
                  return html`<li key=${i.id}>
                    <button class="activity-row" onClick=${() => actions.open({ kind: 'agent', id: a.id, item: i.id })}>
                      <${Avatar} agent=${a} size=${32} />
                      <span class="activity-text">
                        <span class="activity-agent">${a.name}</span>
                        <span class="activity-title">${i.title}</span>
                      </span>
                      ${i.tag && html`<span class="tag" data-tone=${i.tone}>${i.tag}</span>`}
                      <time>${clock(i.at)}</time>
                    </button>
                  </li>`;
                })}
              </ul>
            </section>`)}
        </div>
      </div>
    </div>`;
}
