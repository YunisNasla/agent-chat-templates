// The desktop window's Python side (desktop.py): real folder paths and the log file. In a browser it falls back to previews.
// pywebview adds window.pywebview.api after the page loads, so look it up on each call. It adds it to the outer page, which on
// Windows is frame.html; anywhere else top is this page.
const api = () => (top.pywebview?.api?.log_error ? top.pywebview.api : null);

export const canPickFolder = () => !!api() || 'showDirectoryPicker' in window; // Chrome and Edge

// Browser preview only: a folder handle, or null if cancelled.
async function browse(id) {
  try { return await showDirectoryPicker({ id }); } catch (err) { if (err.name === 'AbortError') return null; throw err; }
}
// Browser preview only: the browser gives just the folder's name, so this path is a guess.
const guessPath = (dir) => `~/${dir.name}`;

// { name, path }, or null if cancelled.
export async function pickFolder() {
  if (api()) return api().pick_folder();
  const dir = await browse('agent-folders');
  return dir && { name: dir.name, path: guessPath(dir) };
}

// The app's own data folder, in Explorer or Finder. Does nothing in a browser.
export const openDataFolder = () => api()?.open_data_folder();

// { path, skills: [{ name, description }] }, or null if cancelled. onReading runs once a folder is chosen, before it is scanned.
export async function pickSkills(onReading) {
  const desktop = api();
  const dir = desktop ? await desktop.pick_folder() : await browse('agent-skills');
  if (!dir) return null;
  onReading?.();
  const found = desktop ? await desktop.read_skills(dir.path) : await readSkills(dir);
  const skills = found.map(({ folder, text }) => skillMeta(text, folder)).sort((a, b) => a.name.localeCompare(b.name));
  return { path: desktop ? dir.path : guessPath(dir), skills };
}

// Browser preview only: read_skills in desktop.py, with the same rule and result.
// The picked folder is one skill if it holds a SKILL.md itself, else each subfolder with one is a skill.
async function readSkills(dir) {
  const read = async (folder) => {
    try { return { folder: folder.name, text: await (await (await folder.getFileHandle('SKILL.md')).getFile()).text() }; }
    catch (err) { if (err.name === 'NotFoundError' || err.name === 'TypeMismatchError') return null; throw err; }
  };
  const own = await read(dir);
  if (own) return [own];
  const found = [];
  for await (const entry of dir.values()) if (entry.kind === 'directory') { const s = await read(entry); if (s) found.push(s); }
  return found;
}

// name and description from a SKILL.md's --- frontmatter. A folded or block description (> or |) joins its indented lines.
function skillMeta(text, fallbackName) {
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const field = (key) => {
    const m = front.match(new RegExp(`^${key}:[ \\t]*(.*)$`, 'm'));
    if (!m) return '';
    let value = m[1].trim();
    if (/^[>|][+-]?$/.test(value)) {
      const rest = front.slice(m.index + m[0].length).split(/\r?\n/).slice(1);
      const lines = [];
      for (const line of rest) { if (!/^\s+\S/.test(line)) break; lines.push(line.trim()); }
      value = lines.join(' ');
    }
    return value.replace(/^(['"])(.*)\1$/, '$2');
  };
  return { name: field('name') || fallbackName, description: field('description') };
}

// Anything can be thrown. An Error gives its stack, plus the message where the stack leaves it out (WebKit, some DOMExceptions); a plain object its JSON.
function describe(error) {
  if (error instanceof Error) { const title = String(error), stack = error.stack ?? ''; return stack.includes(title) ? stack : `${title}\n${stack}`.trim(); }
  return typeof error === 'object' ? JSON.stringify(error) : String(error);
}

const held = []; // errors from before the bridge arrived; a browser never sends them, so keep only the first 50
const send = (text) => { api().log_error(text).catch(() => {}); };
top.addEventListener('pywebviewready', () => held.splice(0).forEach(send));

// Writes to the desktop app's log file, and to the console. Never throws.
export function logError(error, where) {
  let text;
  try { text = describe(error); } catch { text = 'an error that could not be read'; }
  if (where) text = `${where}: ${text}`;
  console.error(text);
  try { if (api()) send(text); else if (held.length < 50) held.push(text); } catch { /* the bridge is gone; the console has it */ }
}
