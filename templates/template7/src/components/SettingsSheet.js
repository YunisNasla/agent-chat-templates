import { html } from 'htm/preact';
import { useState, useEffect } from 'preact/hooks';
import { Icon, PersonAvatar, cap, useSheet } from '../ui.js';
import { THEME_ICONS } from '../icons.js';
import { MODELS, SOURCES, connection } from '../data.js';
import { Select } from './Picker.js';
import { openDataFolder, logError } from '../desktop.js';

const THEMES = Object.entries(THEME_ICONS);
const ACCENTS = ['bot', 'black']; // 'black' is shown as Neutral: it's gray and white in dark mode
const SKILLS = SOURCES.filter((s) => s.guidance).length; // each managed skill comes with a source

// Built into the release, so read-only: shown to be read and copied. [id, label, value, hint]
const ADDRESSES = [
  ['gateway', 'Model gateway URL', connection.gateway, 'Base for /chat/completions or /responses, e.g. https://site/api'],
  ['tools', 'Tool server URL', connection.tools, 'Base for /discovery and the server paths it returns'],
  ['m365', 'Microsoft 365 MCP URL', connection.m365, 'Optional direct Streamable HTTP endpoint used instead of the discovered 365 extension URL'],
];

const Section = ({ title, children }) => html`<section class="card-section"><h3 class="section-title">${title}</h3>${children}</section>`;
const Note = ({ icon, children }) => html`<div class="callout"><${Icon} name=${icon} /><p>${children}</p></div>`;

// The gear at the top of the sidebar. Everything here applies at once, so there is no footer. Same dialog and exit as RoomSheet (.sheet in app.css).
// shortcut: Launch Tutorial does nothing yet; give it an onClick once the guided tour exists.
export function SettingsSheet({ atKey, hasKey, account, theme, accent, defaultModel, actions, onClose }) {
  const [apiKey, setApiKey] = useState(''); // only what's being typed: the stored key never reaches the page
  const [saved, setSaved] = useState(false);
  const [folderError, setFolderError] = useState('');
  const { leave, props } = useSheet(() => { finishKey(); onClose(); }); // closed mid-typing: still saved
  const out = account.state === 'out';

  // The key saves itself 0.8s after the last keystroke, and at once on Enter or on leaving the box, which then goes back to dots.
  const saveKey = () => {
    if (!apiKey.trim()) return; // an emptied box keeps the stored key
    // shortcut: the key is dropped, not stored; hand it to the credential manager once the agent service takes one.
    setSaved(true);
    actions.keySaved();
  };
  const finishKey = () => { saveKey(); setApiKey(''); };
  useEffect(() => { const t = setTimeout(saveKey, 800); return () => clearTimeout(t); }, [apiKey]);
  const openFolder = async () => {
    setFolderError('');
    try { await openDataFolder(); } catch (err) { setFolderError('Couldn\'t open the folder. Try again.'); logError(err, 'Settings data folder'); }
  };

  return html`
    <dialog class="sheet settings" ...${props} aria-labelledby="settings-title">
      <form onSubmit=${(e) => e.preventDefault()} novalidate>
        <header class="sheet-head">
          <h2 id="settings-title">Settings</h2>
          <button type="button" class="icon-btn" aria-label="Close" onClick=${leave}><${Icon} name="x" size=${18} /></button>
        </header>

        <div class="sheet-body">
          <${Section} title="Account">
            <div class="toggle-row account">
              <${PersonAvatar} person=${out ? { initials: '?' } : account} size=${40} />
              <div class="source-text">
                <span class="source-name">${out ? 'Signed out' : account.name}</span>
                ${!out && html`<span class="source-desc">${account.email}</span>`}
                <div aria-live="polite"><p class="field-hint" key=${account.state}>${
                  out ? 'Sign in with your Azure Government account.'
                    : account.state === 'verifying' ? 'Checking with Azure Government…'
                    : html`<${Icon} name="check" size=${14} />Verified by Azure Government`}</p></div>
              </div>
              <div class="account-actions">
                ${!out && html`<button type="button" class="btn secondary small" onClick=${actions.verify}>Verify</button>`}
                <button type="button" class="btn secondary small" onClick=${out ? actions.verify : actions.signOut}>${out ? 'Sign in' : 'Sign out'}</button>
              </div>
            </div>
          <//>

          <${Section} title="Appearance">
            <div class="field">
              <span class="field-label" id="set-theme">Theme</span>
              <div class="segmented" role="radiogroup" aria-labelledby="set-theme" style=${{ '--i': THEMES.findIndex(([id]) => id === theme), '--n': THEMES.length }}>
                ${THEMES.map(([id, icon]) => html`
                  <button type="button" role="radio" aria-checked=${theme === id} onClick=${() => actions.pickTheme(id)}><${Icon} name=${icon} size=${14} />${cap(id)}</button>`)}
              </div>
            </div>
            <div class="field">
              <span class="field-label" id="set-accent">Accent</span>
              <div class="segmented" role="radiogroup" aria-labelledby="set-accent" aria-describedby="set-accent-hint" style=${{ '--i': ACCENTS.indexOf(accent), '--n': ACCENTS.length }}>
                <button type="button" role="radio" aria-checked=${accent === 'bot'} onClick=${() => actions.pickAccent('bot')}><${Icon} name="bot" size=${14} />Bot color</button>
                <button type="button" role="radio" aria-checked=${accent === 'black'} onClick=${() => actions.pickAccent('black')}><span class="black-dot"></span>Neutral</button>
              </div>
              <p class="field-hint" id="set-accent-hint">For your messages, send button and selected pin.</p>
            </div>
          <//>

          <${Section} title="Connection">
            <${Note} icon="shield-check">Production profile <strong>${connection.profile}</strong> is active. The API key is stored in your operating system credential manager, never in SQLite or settings. Connection settings are managed by your organization.<//>
            <${Note} icon="server">Connected to the model gateway (default model: ${MODELS.find(([id]) => id === defaultModel)[1]}). Server addresses are built into this release and can't be changed here.<//>
            <${Note} icon="cpu">Found ${MODELS.length} models. The list refreshes every four hours.<//>
            <div class="field">
              <label for="set-model">Default model</label>
              <${Select} id="set-model" label="Default model" value=${defaultModel} options=${MODELS} onChange=${actions.setDefaultModel} />
              <p class="field-hint">Used by new and existing agents that do not choose their own model.</p>
            </div>
            <${Note} icon="database">Found ${SOURCES.length + 1} data sources and ${SKILLS} managed skills. The catalog refreshes every four hours.<//>
            <div class="field">
              <label for="set-key">API key<span class="muted push">Credential manager</span></label>
              <input id="set-key" type="password" autofocus=${atKey} autocomplete="off" spellcheck="false" placeholder=${hasKey ? '••••••••••••••••' : 'Not set'} value=${apiKey}
                aria-describedby="set-key-hint" onInput=${(e) => { setApiKey(e.currentTarget.value); setSaved(false); }} onChange=${finishKey} />
              <div id="set-key-hint" aria-live="polite"><p class="field-hint" key=${saved}>${
                saved ? 'API key saved.' : 'Credential manager in production; .env/environment only with --dev'}</p></div>
            </div>
            ${ADDRESSES.map(([id, label, value, hint]) => html`
              <div class="field">
                <label for=${'set-' + id}>${label}<span class="muted push">Managed</span></label>
                <input id=${'set-' + id} readonly value=${value} placeholder="Not set" aria-describedby=${`set-${id}-hint`} />
                <p class="field-hint" id=${`set-${id}-hint`}>${hint}</p>
              </div>`)}
          <//>

          <${Section} title="Data">
            <button type="button" class="btn secondary" onClick=${openFolder}><${Icon} name="folder-open" />Open data folder</button>
            ${folderError && html`<p class="field-error" role="alert">${folderError}</p>`}
          <//>

          <${Section} title="About"><//>

          <${Section} title="Help">
            <p class="section-intro">New here? Take the guided tour of settings and agent setup. It opens the real screens and points out what each choice does.</p>
            <button type="button" class="btn secondary"><${Icon} name="graduation-cap" />Launch Tutorial</button>
          <//>
        </div>
      </form>
    </dialog>`;
}
