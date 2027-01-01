import { html } from 'htm/preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { useSheet, token, EASE, still } from '../ui.js';

// The guided tour's cards, in order. Settings → Help → Launch Tutorial starts it, and so does the first open (main.js).
// at: the card main.js opens for it: 'settings', 'start' (Create an agent) or 'agent' (New agent, on `page`). None: the app itself.
// show: the part to outline, or the first and last of several stacked on an agent page, which share one outline (app.css).
// Each has to match; test/tour.html checks them all.
export const STEPS = [
  { title: 'Welcome to Space Agents', show: [], body: html`
    <p>Agents are AI helpers that keep an eye on your work systems and files, tell you what needs attention, and answer questions.</p>
    <p>This quick tour shows you the main settings and how to create your first agent. You can skip it at any time, and relaunch it later from <strong>Settings → Help</strong>.</p>` },
  { title: 'Settings', show: ['.side-top [aria-label="Settings"]'],
    body: html`<p>This gear opens Settings. It's where your account, connection, default model, and app preferences live.</p>` },
  { title: 'Your account', at: 'settings', show: ['.card-section:has(.account)'],
    body: html`<p>The Account section shows your verified Microsoft sign-in. Use <strong>Verify</strong> to refresh it or <strong>Sign out</strong> to lock the workspace.</p>` },
  { title: 'Your API key', at: 'settings', show: ['.field:has(#set-key)'],
    body: html`<p>Your organization gives you an API key for the model gateway. Click <strong>Set up API key</strong> to save it in Windows Credential Manager. The key never enters the app's page or its database.</p>` },
  { title: 'Default model', at: 'settings', show: ['.field:has(#set-model)'],
    body: html`<p>Pick the default model new agents use. Agents that say "Use default" follow this choice, so you can switch models without editing every agent.</p>` },
  { title: 'Connection and data sources', at: 'settings', show: ['.card-section:has(#set-key)'],
    body: html`<p>The Connection section shows the model gateway, model discovery, and company data-source catalog. In a managed release these addresses are read-only; agents still use the API key you saved.</p>` },
  { title: 'Create an agent', show: ['.side-top [aria-label="New"]'],
    body: html`<p>This compose button starts a new agent (or press Ctrl N). Click <strong>Next</strong> and we'll open it.</p>` },
  { title: 'Start from a template', at: 'start', show: ['.start-picker .welcome-grid'],
    body: html`<p>Templates are ready-made starting points for email, Teams, meetings, Jira, and local documents. Pick one, or <strong>Start from scratch</strong>. Everything is editable next.</p>` },
  { title: 'General: name and avatar', at: 'agent', page: 'general', show: ['.avatar-edit', '.field:has(#agent-name)'],
    body: html`<p>Give your agent a clear name and an avatar. The name is what you'll see in the sidebar and in rooms.</p>` },
  { title: 'Instructions and skills', at: 'agent', page: 'instructions', show: ['.field:has(#agent-instr)', '.card-section:has(#agent-skills)'],
    body: html`<p>Instructions are the agent's standing orders in plain English: who it helps, what matters, and how to respond. Skills add reusable know-how, loaded only when the task needs it.</p>` },
  { title: 'Model and long tasks', at: 'agent', page: 'model', show: ['.field:has(#agent-model)', '.card-section:has(#agent-compact)'],
    body: html`<p>Choose a specific model or follow your default. <strong>Long tasks</strong> controls automatic summarizing so big jobs don't overflow the model's memory.</p>` },
  { title: 'Data sources', at: 'agent', page: 'sources', show: ['.card-page-inner > .source-list', '.card-section:has(> .source-list)'],
    body: html`<p>Pick which company systems the agent can use, like Jira, Confluence, or Microsoft 365. Data sources are read-only unless you explicitly enable a write category, and every write still stops for your approval.</p>` },
  { title: 'Files and folders', at: 'agent', page: 'files', show: ['.card-section:has(.section-head)', '.card-section:has(#agent-new-files)'],
    body: html`<p>Grant folders the agent may read. <strong>Read & write</strong> lets it save documents there, but it can never delete files, create programs, or save into system or hidden folders. Changes to existing files come back as reviewable cards you can Apply, Undo, or Discard.</p>` },
  { title: 'Schedule and task', at: 'agent', page: 'schedule', show: ['.toggle-row:has(#agent-auto)', '.field:has(#agent-notify-level)'],
    body: html`<p>Turn on <strong>Run automatically</strong> to have the agent check in on a schedule while the app is open. Describe what it should do each run in <strong>What should it do on each run?</strong>, and choose when notifications are worth interrupting you.</p>` },
  { title: 'Advanced', at: 'agent', page: 'advanced', show: ['.field-row:has(#agent-max-calls)', '.field:has(.manifest)'],
    body: html`<p>Advanced holds the safety limits: maximum tool calls and working time, memory notes, creativity, and the raw manifest. The defaults are sensible for most agents.</p>` },
  { title: 'You\'re ready', show: [],
    body: html`<p>That's the tour. Create your agent, then chat with it, click <strong>Run now</strong> to try its task, or leave it on a schedule. You can relaunch this tutorial any time from <strong>Settings → Help → Launch Tutorial</strong>.</p>` },
];

// The tour's card. It is the top modal, so nothing behind it can be used. The screen a step opened can still be scrolled:
// a see-through pane lies over its page and carries the scrolling across. Inside this dialog, so it isn't blocked too.
// Its title takes focus, as in UpdateCard: a ring around Next would compete with the outlined part.
// onStep(step, swap): show that card. swap: one open card gives way to another, so the dim behind them holds (app.css).
export function Tour({ step, onStep, onEnd }) {
  const { title, body, at, show } = STEPS[step];
  const last = step === STEPS.length - 1;
  const moving = useRef(false); // an open card is on its way out, and the next step follows it
  // Not useSheet's own props: they close on a click outside, and a stray click shouldn't end the tour.
  const { ref, close, leave, closing } = useSheet(onEnd, () => { if (!moving.current) { exitCard(true); close(); } });
  const pane = useRef(null);
  const was = useRef(null); // on the last step: where this card sat, what was open under it, and the button pressed

  // main.js closes the cards it opened by no longer drawing them; this plays their usual exit first.
  const exitCard = (how) => {
    const card = document.querySelector('.app > .sheet:not(.tour)');
    if (card) card.dataset.closing = how;
    return card;
  };
  const go = (to) => {
    if (moving.current || closing) return;
    was.current = { rect: ref.current.getBoundingClientRect(), at, button: document.activeElement };
    const next = STEPS[to].at;
    if (next === at || !exitCard(next ? 'hold' : true)) return onStep(to, false);
    moving.current = true;
    setTimeout(() => { moving.current = false; onStep(to, !!next); }, token('--duration-fast')); // = .sheet[data-closing]
  };

  // Before the paint: outline the parts, and glide from the old spot.
  useLayoutEffect(() => {
    const parts = show.map((s) => document.querySelector(s));
    parts.forEach((el, i) => { el.dataset.tour = parts.length === 1 ? 'only' : i ? 'last' : 'first'; });
    if (was.current && !still()) {
      const a = was.current.rect, b = ref.current.getBoundingClientRect();
      // By the bottom corner: the buttons are there, and cards differ in height.
      const dx = a.left - b.left, dy = a.bottom - b.bottom;
      if (dx || dy) ref.current.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: token('--duration'), easing: EASE });
    }
    return () => parts.forEach((el) => { delete el.dataset.tour; });
  }, [step]);

  // After the card this step opened has opened itself (useSheet): go back on top of it, and scroll it to the part.
  useEffect(() => {
    if (!was.current) return; // just started: useSheet opened this one
    const { button } = was.current, same = was.current.at === at;
    if (!same) { ref.current.close(); ref.current.showModal(); }
    (button.isConnected ? button : ref.current.querySelector('h2')).focus(); // the button pressed keeps focus; card 1 has no Back
    if (!at) return;
    const part = document.querySelector('[data-tour]'), page = part.closest('.sheet-body, .card-page, .sheet'), over = pane.current;
    const place = () => {
      const { left, top, width, height } = page.getBoundingClientRect();
      for (const [k, px] of Object.entries({ left, top, width, height })) over.style[k] = px + 'px';
      over.firstElementChild.style.height = `calc(100% + ${page.scrollHeight - page.clientHeight}px)`; // the same way to go as the page
      over.tabIndex = page.scrollHeight > page.clientHeight ? 0 : -1; // a click or Tab lets the keys scroll it; no Tab stop if it all fits
    };
    if (!same) over.showPopover();
    place();
    // The pane does the scrolling, so find where the part is, then go there from where the page was.
    const from = page.scrollTop, smooth = same && !still();
    part.scrollIntoView({ block: part.offsetHeight > page.clientHeight ? 'start' : 'center', behavior: 'instant' });
    const to = page.scrollTop;
    if (smooth) page.scrollTop = from;
    over.scrollTop = page.scrollTop;
    if (smooth) over.scrollTo({ top: to, behavior: 'smooth' });
    over.onscroll = () => { page.scrollTop = over.scrollTop; };
    addEventListener('resize', place);
    addEventListener('transitionend', place); // the card moves a little as it opens
    return () => { removeEventListener('resize', place); removeEventListener('transitionend', place); };
  }, [step]);

  return html`
    <dialog class="sheet tour" ref=${ref} data-closing=${closing} data-place=${at ? 'beside' : show.length ? 'under' : 'center'}
      aria-labelledby="tour-title" aria-describedby="tour-text">
      <div class="tour-top">
        <span class="muted">${step + 1} of ${STEPS.length}</span>
        ${!last && html`<button type="button" class="btn ghost small" onClick=${leave}>Skip tutorial</button>`}
      </div>
      <div aria-live="polite">
        <div class="tour-text" key=${step}>
          <h2 id="tour-title" tabindex="-1" autofocus>${title}</h2>
          <div id="tour-text">${body}</div>
        </div>
      </div>
      <div class="tour-foot">
        ${step > 0 && html`<button type="button" class="btn soft" key="back" onClick=${() => go(step - 1)}>Back</button>`}
        <button type="button" class="btn ink" key="next" onClick=${() => (last ? leave() : go(step + 1))}>${last ? 'Done' : 'Next'}</button>
      </div>
      ${at && html`<div class="tour-scroll" popover="manual" ref=${pane} key=${at} role="group" aria-label="${title}, scrollable page"><div></div></div>`}
    </dialog>`;
}
