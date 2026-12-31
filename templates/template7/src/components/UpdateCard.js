import { html } from 'htm/preact';
import { Icon, useSheet } from '../ui.js';

// Says a newer version is out. ?signin&update opens it over the sign-in page (main.js).
// The title takes focus: the card opens unasked, so a stray Enter must not press a button.
export function UpdateCard({ version, features, onClose }) {
  const { leave, props } = useSheet(onClose);
  return html`
    <dialog class="sheet update" ...${props} aria-labelledby="update-title" aria-describedby="update-desc">
      <header class="sheet-head">
        <h2 id="update-title" tabindex="-1" autofocus>Update available</h2>
        <button type="button" class="icon-btn" aria-label="Close" onClick=${leave}><${Icon} name="x" size=${18} /></button>
      </header>
      <div class="sheet-body">
        <div id="update-desc" class="notice"><${Icon} name="circle-alert" />
          <p>A new version of Space Agents is available! <span class="key-hint">Please update to the latest version</span></p>
        </div>
        <div>
          <h3 class="section-title">What's new in ${version}</h3>
          <p class="update-text">Please update to version ${version} from Approved Software! New features include ${features}.</p>
        </div>
      </div>
      <footer class="sheet-foot"><button type="button" class="btn soft" onClick=${leave}>Not now</button></footer>
    </dialog>`;
}
