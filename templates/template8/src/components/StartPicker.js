import { html } from 'htm/preact';
import { useEffect } from 'preact/hooks';
import { Icon, useSheet } from '../ui.js';
import { StarterGrid } from './Welcome.js';

// + → New agent: pick a starting point, then the agent settings card opens filled in.
// Same dialog and exit as AgentSheet (.sheet in app.css). Picking hands off: this card fades
// under the settings card while the backdrop stays dark (.sheet[data-closing="handoff"]).
export function StartPicker({ onPick, onClose }) {
  const { ref, close, leave, closing, props } = useSheet(onClose);
  useEffect(() => { ref.current.querySelector('.welcome-card').focus(); }, []);

  return html`
    <dialog class="sheet start-picker" ...${props} aria-labelledby="start-title" aria-describedby="start-desc">
      <header class="sheet-head">
        <h2 id="start-title">Create an agent</h2>
        <button type="button" class="icon-btn has-tip" aria-label="Close" onClick=${leave}><${Icon} name="x" size=${18} /><span class="tip" aria-hidden="true">Close</span></button>
      </header>
      <div class="start-body">
        <p id="start-desc" class="section-intro">Pick a starting point. You can change everything on the next screen.</p>
        <${StarterGrid} onPick=${(draft) => { if (closing) return; close(onClose, 'handoff'); onPick(draft); }} />
      </div>
    </dialog>`;
}
