import { Component } from 'preact';
import { html } from 'htm/preact';
import { logError } from '../desktop.js';

// main.js imports this file first, so these are listening before any other module runs.
// Drawing errors never reach them: the boundary below catches and logs those.
addEventListener('error', (e) => logError(e.error ?? e.message, 'uncaught'));
addEventListener('unhandledrejection', (e) => logError(e.reason, 'unhandled rejection'));

// Shows a Reload screen in place of whatever inside it failed to draw.
export class ErrorBoundary extends Component {
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { logError(error, 'drawing'); }
  render({ children }, { failed }) {
    return failed ? html`
      <div class="empty" role="alert">
        <h2>Something went wrong</h2>
        <p>Reload the app to continue.</p>
        <button class="btn primary" onClick=${() => location.reload()}>Reload</button>
      </div>` : children;
  }
}
