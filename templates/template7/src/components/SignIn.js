import { html } from 'htm/preact';
import { Icon } from '../ui.js';

// Shown in place of the app by ?signin, and by ?signin=failed with the warning (main.js).
// shortcut: looks only, the buttons do nothing. Once the agent service can sign in, Try again checks for the token
// without the browser and Sign in with Microsoft opens it; show this page whenever the account is signed out.
export function SignIn({ failed }) {
  return html`
    <main class="signin">
      <div class="signin-card">
        <div class="signin-brand"><img src="logo/logo.svg" width="40" height="40" alt="" />Space Agents</div>
        <h1>Sign in to continue</h1>
        <p class="signin-intro">Space Agents requires your organization account. Sign-in opens securely in your system browser and returns here when complete.</p>
        ${failed && html`<div class="notice" role="alert"><${Icon} name="circle-alert" /><p>Microsoft sign-in did not return an access token. Sign in again.</p></div>`}
        <div class="signin-actions">
          ${failed && html`<button type="button" class="btn soft">Try again</button>`}
          <button type="button" class="btn ink"><img src="logo/microsoft.svg" width="15" height="15" alt="" />Sign in with Microsoft</button>
        </div>
        <p class="signin-note">Requests basic profile access only</p>
      </div>
    </main>`;
}
