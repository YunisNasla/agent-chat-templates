// Demo data. Synthetic: names, numbers and messages are invented. Swap for the agent API.

// Microsoft 365 services, each checked on its own. write: the endpoint advertises write tools (demo flag; read it
// from the 365 server's tool list when wiring this up), so "Read and write" is offered.
export const M365 = [
  { id: 'outlook', name: 'Outlook', desc: 'Email, calendars, and attachments', write: true },
  { id: 'teams', name: 'Teams', desc: 'Chats, channels, meetings, and transcripts', write: true },
  { id: 'sharepoint', name: 'SharePoint / OneDrive', desc: 'Sites, lists, libraries, and files', write: true },
];
// Company data sources: read-only. icon: a Lucide name in src/icons.js. guidance: the managed skill that comes with it.
const LOADS = 'Tools load when the agent starts work.';
export const SOURCES = [
  { id: 'cam', icon: 'server', name: 'CAM Data', desc: 'Query Costpoint and IMS data about EACs, EV metrics, task status, slippage and more.', guidance: 'CAM EAC Analysis' },
  { id: 'charts', icon: 'chart-column', name: 'Chart Generator', desc: LOADS },
  { id: 'confluence', icon: 'book-open', name: 'Confluence', desc: 'Search all of Confluence for information that helps answer your queries.' },
  { id: 'contracts', icon: 'scroll-text', name: 'Contracts', desc: 'Query information about contracts from Costpoint: period of performance, funding types, clauses, subcontracts and more.', guidance: 'Contract Analysis' },
  { id: 'docproc', icon: 'file-search', name: 'Document Processor', desc: LOADS },
  { id: 'docx', icon: 'file-text', name: 'Docx Generator', desc: LOADS },
  { id: 'duckdb', icon: 'database', name: 'DuckDB', desc: LOADS },
  { id: 'excel', icon: 'file-spreadsheet', name: 'Excel Generator', desc: LOADS },
  { id: 'ims', icon: 'chart-gantt', name: 'IMS', desc: LOADS },
  { id: 'bom', icon: 'package', name: 'Inventory BOM', desc: 'Query inventory data: find how many of a given part type are available and where they\'re located.', guidance: 'Inventory BOM Data' },
  { id: 'inventory-duckdb', icon: 'warehouse', name: 'Inventory DuckDB', desc: LOADS },
  { id: 'jira', icon: 'kanban', name: 'Jira', desc: 'Pull all status and information from Jira tickets, epics, roadmaps, and more.' },
  { id: 'lob', icon: 'chart-line', name: 'Line of Balance', desc: LOADS },
  { id: 'manufacturing', icon: 'factory', name: 'Manufacturing', desc: 'Query information from Manufacturo regarding MO status, steps, non-conformances and more.', guidance: 'Manufacturo Analysis' },
  { id: 'operations', icon: 'workflow', name: 'Operations', desc: 'Unified Manufacturo and Costpoint tool for pulling a wide variety of data regarding POs, PRs, MOs and more.' },
  { id: 'ppt', icon: 'presentation', name: 'PPT Generator', desc: LOADS },
  { id: 'procurement', icon: 'shopping-cart', name: 'Procurement', desc: 'Query procurement status info regarding POs and PRs, notes and expediting, expected delivery dates and more.', guidance: 'Procurement Analysis' },
  { id: 'purchase-orders', icon: 'receipt', name: 'Purchase Orders', desc: 'Query which suppliers are approved for use, which to use for certain products, and expected delivery times.', guidance: 'Supply Chain Purchase Orders' },
  { id: 'vendor', icon: 'handshake', name: 'Vendor', desc: 'Vendor data' },
];
// Dropdown options for the agent card, as [value, label]. Values are the manifest's.
export const MODELS = [['gpt-5.6-luna', 'GPT-5.6 Luna', 'Luna'], ['amazon-ergo', 'Amazon Ergo'], ['muse-glimmer', 'Muse Glimmer']]; // a third item is the short name
// An agent's or facilitator's choices: '' follows the default model picked in Settings, and names it.
export const modelOptions = (defaultId) => {
  const [, name, short = name] = MODELS.find(([id]) => id === defaultId);
  return [['', `Default (${short})`], ...MODELS];
};
export const M365_ACCESS = [['read_only', 'Read only'], ['read_write', 'Read and write']];
export const FOLDER_ACCESS = [['read', 'Read only'], ['write', 'Read and write']];
export const NEW_FILES = [['allow', 'Save automatically'], ['ask', 'Ask me first']];
export const EXISTING_FILES = [['ask', 'Ask me first'], ['allow', 'Apply automatically (keep a backup)']];
export const NOTIFY_LEVELS = [['urgent', 'Only urgent things'], ['action', 'Things that need my action'], ['all', 'Everything it finds']];
// How often a schedule runs on each picked day, in minutes. 1440 = once a day, at its From time.
export const FREQUENCIES = [[15, 'Every 15 minutes'], [30, 'Every 30 minutes'], [60, 'Every hour'], [120, 'Every 2 hours'],
  [240, 'Every 4 hours'], [480, 'Every 8 hours'], [1440, 'Once a day']];
// Day buttons, Monday first. Numbers are Date.getDay() (0 = Sunday).
export const WEEKDAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];

// Settings: who is signed in, and the connection built into the release. Shown nowhere else.
// state: 'verified', 'verifying' or 'out'.
export const account = { name: 'Riley Park', initials: 'RP', email: 'riley.park@example.com', state: 'verified' };
// shortcut: hasKey is a sample; ask the credential manager at startup once the agent service can.
export const connection = { hasKey: false, profile: 'default', gateway: 'https://gateway.example.com/api', tools: 'https://tools.example.com', m365: '' };

// The Update available card.
// shortcut: a sample; ask for the latest version at startup once the agent service can.
export const update = { version: '0.1.1', features: 'approval cards for agent changes, tool calls in chat and @mentions in rooms' };

// Welcome page templates: name and description only; the New agent sheet fills in the rest.
export const TEMPLATES = [
  { name: 'Document Summarizer', description: 'Answers questions about the files in a folder you choose.' },
  { name: 'Email Manager', description: 'Summarizes recent email and flags urgent messages awaiting your reply.' },
  { name: 'Jira Triage', description: 'Summarizes new and updated issues assigned to you or your team.' },
  { name: 'Meeting Prep', description: 'Builds a short briefing for each of your upcoming meetings.' },
  { name: 'Teams Bot', description: 'Summarizes recent Teams chats and highlights urgent action items.' },
];

// A time today, or some days back, in ms. Every date here is ms or null and is put into words on display (ui.js).
const ago = (days, h, m) => { const d = new Date(); d.setDate(d.getDate() - days); d.setHours(h, m, 0, 0); return d.getTime(); };

// status: running | idle | paused | failed. pinned: 0, or when it was pinned (tile order). At most 3 show as tiles atop the sidebar.
// last: its last run, null = never. next, its next run, is worked out at load (main.js).
export const agents = [
  {
    id: 'brief', name: 'Morning Brief', icon: 'astronaut', tint: 'orange', status: 'running', pinned: 1,
    doing: 'Reading 38 new emails',
    description: 'Reads overnight email and your calendar, then posts a summary before you start.',
    instructions: 'Every weekday, read my unread email and today\'s calendar. List what needs a reply today, with the deadline. Keep it under 150 words. Never send email without my OK.',
    auto: true, days: [1, 2, 3, 4, 5], every: 1440, from: '07:30', until: '09:00', last: ago(0, 7, 30),
    m365: { outlook: 'read_write' }, sources: [],
  },
  {
    id: 'jira', name: 'Jira Sweeper', icon: 'meteor', tint: 'blue', status: 'idle', pinned: 2,
    description: 'Closes stale tickets in your projects and flags the ones that need a decision.',
    instructions: 'In SAT-BUS and GND-OPS, find tickets with no update for 30 days. Close the ones marked Done in comments. List the rest for me with one line each.',
    auto: true, days: [0, 1, 2, 3, 4, 5, 6], every: 1440, from: '16:00', until: '17:00', last: ago(1, 16, 2),
    sources: ['jira'],
  },
  {
    id: 'telemetry', name: 'Telemetry Watch', icon: 'satellite', tint: 'violet', status: 'idle', pinned: 3,
    description: 'Checks test telemetry each morning and flags anything out of limits.',
    instructions: 'Each morning, read yesterday\'s thermal vac telemetry. Flag any channel outside its limits, with the time it happened. Never change the archive.',
    auto: true, days: [0, 1, 2, 3, 4, 5, 6], every: 1440, from: '06:00', until: '08:00', last: null,
    sources: [],
  },
  {
    id: 'teams', name: 'Teams Digest', icon: 'headset', tint: 'pink', status: 'paused',
    description: 'Summarizes the channels you follow into one daily digest.',
    instructions: 'Summarize #program-office, #thermal and #launch-ops. Skip bot messages. Mention me only when someone asks me something.',
    auto: true, days: [1, 2, 3, 4, 5], every: 1440, from: '12:00', until: '13:00', last: ago(4, 12, 0),
    m365: { teams: 'read_only' }, sources: [],
  },
  {
    id: 'contracts', name: 'Contract Reader', icon: 'shades', tint: 'teal', status: 'failed',
    description: 'Reads new contracts in your folder and flags clauses that need legal review.',
    instructions: 'Watch Documents\\Contracts. For each new file, list indemnity, liability cap and termination clauses that differ from our standard terms.',
    auto: true, days: [5], every: 1440, from: '09:00', until: '11:00', last: ago(4, 9, 0),
    model: 'muse-glimmer', sources: ['contracts'], folders: [{ name: 'Contracts', path: '~/Documents/Contracts', access: 'read' }],
  },
  {
    id: 'timesheet', name: 'Timesheet Helper', icon: 'hardhat', tint: 'green', status: 'idle',
    description: 'Fills in your weekly timesheet from your calendar for you to check.',
    instructions: 'Every Friday, draft my timesheet from calendar events, by charge code. Leave it unsubmitted for me to review.',
    auto: true, days: [5], every: 1440, from: '15:00', until: '16:00', last: ago(13, 15, 0),
    m365: { outlook: 'read_only' }, sources: [],
  },
  {
    id: 'eac', name: 'EAC Tracker', icon: 'jetpack', tint: 'brown', status: 'idle',
    description: 'Checks each Monday which control accounts are drifting from their estimate at completion.',
    instructions: 'Every Monday, pull EAC and EV data for my control accounts. List any with a cost or schedule variance over 10%, with the driver in one line. Don\'t change anything in CAM.',
    auto: true, days: [1], every: 1440, from: '08:00', until: '09:00', last: ago(4, 8, 0),
    sources: ['cam'],
  },
  {
    id: 'po', name: 'PO Chaser', icon: 'ringed', tint: 'ink', status: 'running',
    description: 'Finds late purchase orders for your parts and drafts the expedite note to the supplier.',
    instructions: 'Each weekday, check open POs for my programs. For any past its promised date, draft a polite expedite email to the supplier contact. Never send without my OK.',
    auto: true, days: [1, 2, 3, 4, 5], every: 1440, from: '10:00', until: '11:00', last: ago(1, 10, 0),
    m365: { outlook: 'read_write' }, sources: ['procurement'],
  },
  {
    id: 'ncr', name: 'NCR Watch', icon: 'wizard', tint: 'green', status: 'running',
    doing: 'Checking 12 new NCRs',
    description: 'Watches new non-conformance reports and flags the ones that hold up a build.',
    instructions: 'Every 4 hours on weekdays, read new NCRs in Manufacturo. Flag any that block an open MO, with the part, the MO and who owns the disposition.',
    auto: true, days: [1, 2, 3, 4, 5], every: 240, from: '08:00', until: '18:00', last: ago(0, 12, 0),
    sources: ['manufacturing'],
  },
  {
    id: 'standup', name: 'Standup Notes', icon: 'moonlet', tint: 'blue', status: 'idle',
    description: 'Turns the morning standup transcript into notes with owners, saved to the team folder.',
    instructions: 'After the 9:00 AM standup, read the Teams transcript. Write short notes with each action and its owner, and save them to the team\'s SharePoint folder.',
    auto: true, days: [1, 2, 3, 4, 5], every: 1440, from: '09:30', until: '10:30', last: ago(0, 9, 30),
    m365: { teams: 'read_only', sharepoint: 'read_write' }, sources: [], folders: [{ name: 'Launch', path: '~/Documents/Launch', access: 'write' }],
  },
];

export const rooms = [
  { id: 'launch', name: 'Launch readiness', theme: 'Track everything that could hold up the launch and flag it early.', members: ['brief', 'contracts'], model: '', hops: 10, unread: 3 },
  { id: 'suppliers', name: 'Supplier follow-ups', theme: 'Keep supplier contracts, renewals and lead times on track.', members: ['contracts'], model: '', hops: 10, unread: 0 },
];

// The tool calls behind each agent's sample answers; Run now, a chat reply and Audit play them again (main.js).
// Each: name, the tool's own; source, an M365 or SOURCES id, or 'folder'; doing and done, its words while it runs and after;
// result, a few words on what came back; input and output, exactly as sent and returned (text or JSON); ms, how long it took.
// state: running | done | failed (output is then the error) | stopped. Words for a call that comes without any: ToolCalls.js.
const call = (id, source, name, doing, done, result, ms, input, output) => ({ id, source, name, state: 'done', doing, done, result, ms, input, output });
export const calls = {
  brief: [
    call('c1', 'outlook', 'outlook_list_messages', 'Checking unread email', 'Checked unread email', '38 new', 1900,
      { folder: 'Inbox', unread: true, since: 'yesterday 5:00 PM' },
      { total: 38, messages: [{ id: 'm-201', from: 'Ops Scheduling', subject: 'Thermal vac slot moved to 1:00 PM' }, { id: 'm-198', from: 'Finance', subject: 'PO 44817 needs your approval' }, { id: 'm-187', from: 'Design Review', subject: 'Notes and open actions' }], next: 'page-2' }),
    call('c2', 'outlook', 'outlook_get_message', 'Reading "Thermal vac slot moved"', 'Read "Thermal vac slot moved"', 'From Ops Scheduling', 1200,
      { id: 'm-201' }, 'From: Ops Scheduling\nSubject: Thermal vac slot moved to 1:00 PM\n\nHi,\n\nThe chamber is free from 1:00 PM today instead of 10:00 AM. Please confirm before noon so we can tell the test team.\n\nThanks'),
    call('c3', 'outlook', 'outlook_list_events', 'Checking your calendar', 'Checked your calendar', '5 meetings', 1400,
      { day: 'today' }, { events: [{ start: '09:00', title: 'Standup' }, { start: '10:00', title: 'Thermal vac test' }, { start: '11:30', title: 'Supplier call' }, { start: '14:00', title: 'Design review' }, { start: '16:00', title: 'Weekly status' }] }),
  ],
  jira: [
    call('c1', 'jira', 'jira_search_issues', 'Searching for stale tickets', 'Searched for stale tickets', '14 tickets', 2100,
      { jql: 'project in (SAT-BUS, GND-OPS) AND statusCategory != Done AND updated <= -30d', fields: ['summary', 'status', 'assignee', 'comment'], maxResults: 50 },
      { total: 14, issues: [{ key: 'SAT-BUS-190', status: 'In Progress', lastComment: 'Done, see drawing rev C.' }, { key: 'SAT-BUS-205', status: 'To Do', lastComment: 'Same as SAT-BUS-188.' }, { key: 'SAT-BUS-212', status: 'In Progress', assignee: null }, { key: 'GND-OPS-88', status: 'Blocked', blockedBy: 'GND-OPS-71 (Done)' }] }),
    call('c2', 'jira', 'jira_get_comments', 'Reading ticket comments', 'Read ticket comments', '31 comments', 1700,
      { keys: ['SAT-BUS-190', 'SAT-BUS-194', 'SAT-BUS-201', 'SAT-BUS-205', 'SAT-BUS-207', 'SAT-BUS-209'] },
      { count: 31, markedDone: ['SAT-BUS-190', 'SAT-BUS-194', 'SAT-BUS-201'], duplicates: { 'SAT-BUS-188': ['SAT-BUS-205', 'SAT-BUS-207', 'SAT-BUS-209'] } }),
    call('c3', 'jira', 'jira_transition_issues', 'Closing 6 tickets', 'Closed 6 tickets', '6 of 6', 2400,
      { keys: ['SAT-BUS-190', 'SAT-BUS-194', 'SAT-BUS-201', 'SAT-BUS-205', 'SAT-BUS-207', 'SAT-BUS-209'], to: 'Done' }, { updated: 6, errors: [] }),
  ],
  contracts: [
    call('c1', 'folder', 'list_files', 'Looking in Contracts', 'Looked in Contracts', '1 new file', 400,
      { path: 'C:\\Users\\riley\\Documents\\Contracts', since: 'last run' }, { files: [{ name: 'Vendor 7 MSA.pdf', size: 482113 }] }),
    call('c2', 'folder', 'read_file', 'Opening Vendor 7 MSA.pdf', 'Read Vendor 7 MSA.pdf', '24 pages', 2600,
      { path: 'C:\\Users\\riley\\Documents\\Contracts\\Vendor 7 MSA.pdf' }, 'MASTER SERVICES AGREEMENT\n\n1. Term. This Agreement runs for 24 months from the Effective Date.\n2. Indemnity. Each party indemnifies the other against third-party claims.\n3. Liability. Liability is capped at the fees paid in the previous 12 months.'),
  ],
  eac: [
    call('c1', 'cam', 'cam_query_eac', 'Querying CAM Data', 'Queried CAM Data', '22 accounts', 3100,
      { accounts: 'mine', metrics: ['EAC', 'CV%', 'SV%'], period: 'current' },
      'account,name,cv_pct,sv_pct\n1.3.2,Avionics,-14,-6\n1.4.1,Structures,-3,-11\n2.1.0,Ground SW,-12,-4\n… 19 more rows'),
  ],
  po: [
    call('c1', 'procurement', 'procurement_open_pos', 'Checking open POs', 'Checked open POs', '17 open, 2 late', 2300,
      { programs: 'mine', status: 'open' }, { open: 17, late: [{ po: '45120', item: 'Star tracker brackets', vendor: 'Vendor 12', promised: 'Dec 12' }, { po: '45177', item: 'Thermal straps', vendor: 'Vendor 4', promised: 'Dec 15' }] }),
    call('c2', 'outlook', 'outlook_find_contact', 'Finding the supplier contact', 'Found the supplier contact', 'Vendor 12 Order Desk', 900,
      { query: 'Vendor 12 order desk' }, { name: 'Vendor 12 Order Desk', email: 'orders@vendor12.example.com' }),
  ],
  ncr: [
    call('c1', 'manufacturing', 'manufacturo_list_ncrs', 'Listing new NCRs', 'Listed new NCRs', '12 new', 1800,
      { status: 'new', since: 'last run' }, { total: 12, ncrs: ['NCR-2291', 'NCR-2292', 'NCR-2293', 'NCR-2295'] }),
    call('c2', 'manufacturing', 'manufacturo_get_mo', 'Checking 12 new NCRs', 'Checked 12 new NCRs', 'None block an MO', 2700,
      { ncrs: 12, include: ['mo', 'owner'] }, { blocking: [] }),
  ],
  manager: [
    call('c1', 'agents', 'agents_list', 'Reading agent settings', 'Read agent settings', '10 agents', 1100, { include: ['schedule', 'sources', 'limits'] }, { total: 10, paused: ['Teams Digest'], missingSources: { 'Telemetry Watch': ['duckdb'] } }),
    call('c2', 'agents', 'agents_run_history', 'Checking recent runs', 'Checked recent runs', '43 runs', 1500, { days: 14 }, { runs: 43, failed: [{ agent: 'Contract Reader', error: 'Vendor 7 MSA.pdf is open in another program' }], noRuns: ['Timesheet Helper'] }),
  ],
};
// What an agent's sample run stops to ask for before it can finish.
export const asks = {
  po: { title: 'Expedite PO 45120 with Vendor 12', meta: 'Asks for a new ship date · 1 recipient', state: null,
    doing: 'Sending', done: 'Sent', notDone: 'Not sent', failed: 'Couldn\'t send. Outlook didn\'t respond.', denyReply: 'OK, I won\'t send it.',
    preview: {
      rows: [['To', 'Vendor 12 Order Desk'], ['Subject', 'PO 45120: request for updated ship date']],
      body: 'Hello,\n\nPO 45120 for the star tracker brackets was promised for December 12. Could you share an updated ship date?\n\nThank you',
    } },
};
// The first n calls, the last of them as it stands: still running, or failed.
const upTo = (list, n, last) => list.slice(0, n).map((c, i) => (i === n - 1 ? { ...c, ...last } : c));
const RUNNING = { state: 'running', output: null };

// Thread keys: agent id or `room:<id>`. `from` is 'me' or an agent id.
// Rows: { event }, { new } (unread divider), a message, or a time-only { at } (a new chat). Each has an `id`. `at` is ms;
// the chat draws a time header wherever an hour has passed since the row before (Conversation.js).
// event: stopped (with names, in a room, and next, the run still to come) | paused | resumed. Its words are eventText in Conversation.js.
// Message text (Text.js): blank line = new paragraph, "- " = bullet, "1. " = numbered step, "# " = heading, **bold**, @Name = mention. Never HTML.
// A message can carry the tool calls behind it: calls, took (ms, start to answer) and, while the agent still works, live. It gets its text when the work ends.
// A message can also carry one extra: card (result rows), approval, or run.
// run makes it a run: only the tool calls line while it's live or if it's stopped, then its report (RunReport.js). Its text is the report's one-line title:
//   scheduled: true when the schedule started it. open: [{ level, title }], reported before and still open.
//   findings: [{ level: 'urgent' | 'action' | 'info', title, changed, text, actions, sources: [{ label, url }] }], only what is new or changed.
//   changed: reported before, and the agent noticed a change since. actions: what you need to do, a line each; none = "No action needed".
//   url: only on a source the service has verified; it opens in the browser. The rest show as plain text.
// With live and an approval on the same message, the run waits for your answer, then goes on to its report (held in ui.js).
// On the message itself: error, the reason a run failed, and actions, what you need to do about it (a line each, may be left out); unseen: true when findings arrive while the agent's chat isn't open.
// The manager's approvals carry change: { agent: its id, or null for a new one, to: only the changed fields, named as in AgentSheet.js }.
// Their title and rows come from it (AgentChange.js), so the card can't differ from what Approve does.
export const threads = {
  brief: [
    { id: 'brief-a', from: 'me', at: ago(1, 16, 12), text: 'What do I need to know before tomorrow? Include anything that could move Thursday.' },
    { id: 'brief-b', from: 'brief', at: ago(1, 16, 13), calls: calls.brief.slice(0, 2), took: 8200,
      text: 'I went through your unread email and the notes from Monday. The short version: tomorrow is fine, but Thursday is at risk, because two things now depend on the same chamber.\n\n# What changed\nThe thermal vacuum campaign ahead of yours needs one more cold soak, after a sensor dropped out overnight. The chamber itself is ready. Ops Scheduling expects to move your 10:00 AM slot, and will send the new time early tomorrow.\n\nFinance is also holding PO 44817. It covers the harness connectors, and the supplier won\'t confirm a ship date until the order is released.\n\n# What it affects\n- A later slot overlaps the design review at 2:00 PM.\n- The harness fit check on Thursday needs the connectors from PO 44817.\n- The range safety brief still lists the old test time.\n\n# What I suggest\n1. **Approve PO 44817** tomorrow morning. That still makes the Thursday delivery.\n2. **Answer Ops Scheduling before noon**, or the slot goes to the next team.\n3. Ask for the design review to start at 3:00 PM if the test moves.\n\nI can draft the messages once the new time is in.' },
    { id: 'brief-c', from: 'me', at: ago(1, 16, 20), text: 'Good, do that. Two more things.\n\nKeep the note to the design review group short, and don\'t mention the sensor. That is still being looked at.\n\nAnd tell me by end of day if Finance releases the PO on their own.' },
    { id: 'brief-d', from: 'brief', at: ago(1, 16, 21), text: 'Will do.' },
    { id: 'brief-1', from: 'brief', at: ago(0, 7, 34), text: 'Two emails need a reply before noon', calls: calls.brief, took: 14200,
      run: { scheduled: true, findings: [
        { level: 'action', title: 'Thermal vacuum test moved to 1:00 PM', text: 'Ops Scheduling moved today\'s slot from 10:00 AM and wants an answer before noon.',
          actions: ['Confirm the new time with Ops Scheduling'], sources: [{ label: 'Thermal vac slot moved to 1:00 PM', url: 'https://outlook.example.com/mail/m-201' }] },
        { level: 'action', title: 'PO 44817 is waiting on your sign-off', text: 'Finance can\'t release the order until you approve it.',
          actions: ['Approve PO 44817'], sources: [{ label: 'PO 44817 needs your approval', url: 'https://outlook.example.com/mail/m-198' }] },
        { level: 'info', title: 'Design review notes are out', text: 'Three open actions are assigned to you, due Friday.', sources: [{ label: 'Outlook, Notes and open actions' }] },
      ] } },
    { id: 'brief-e', from: 'brief', at: ago(0, 7, 35), text: 'I added the three design review actions to your task list.' },
    { id: 'brief-f', from: 'brief', at: ago(0, 7, 37), text: 'The supplier call moved to 11:30 AM. It no longer overlaps standup, so you can take both.\n\nThe supplier asked for the updated drawing before the call. Rev C is in the Launch folder.' },
    { id: 'brief-2', from: 'me', at: ago(0, 7, 40), text: 'Draft the reply to Ops confirming 1:00 PM.' },
    { id: 'brief-3', from: 'brief', at: ago(0, 7, 41), text: 'Here it is. I\'ll save it to your Outlook Drafts once you say so.',
      approval: { title: 'Reply to Ops scheduling', meta: 'Confirms the 1:00 PM thermal vac slot · 3 recipients', state: null,
        doing: 'Saving draft', done: 'Saved to Outlook Drafts', notDone: 'Draft not saved', failed: 'Couldn\'t save the draft. Outlook didn\'t respond.', denyReply: 'OK, I won\'t save it.',
        preview: {
          rows: [['Destination', 'Outlook Drafts - message will not be sent'], ['To', 'Ops Scheduling (3 people)'], ['Subject', 'RE: Thermal vac slot moved to 1:00 PM']],
          body: 'Hi all,\n\nConfirming the thermal vacuum test at 1:00 PM today. Please let the test team know.\n\nThanks',
          tip: 'This message will be saved as a draft and will not be sent. A visible AI response disclosure will be appended to the draft.',
        } } },
    { id: 'brief-5', from: 'brief', at: ago(0, 9, 15), live: true, run: { scheduled: true }, calls: upTo(calls.brief, 1, { ...RUNNING, doing: 'Reading 38 new emails' }) },
  ],
  jira: [
    { id: 'jira-1', from: 'jira', at: ago(1, 16, 2), text: 'Closed 6 stale tickets, 2 need your call', calls: calls.jira, took: 18400,
      run: { scheduled: true, findings: [
        { level: 'action', title: 'SAT-BUS-212 has no owner', text: 'Harness rework. No update since October 30, and its owner left the team.',
          actions: ['Close it, or give it a new owner'], sources: [{ label: 'SAT-BUS-212', url: 'https://jira.example.com/browse/SAT-BUS-212' }] },
        { level: 'action', title: 'GND-OPS-88 is no longer blocked', changed: true, text: 'Antenna calibration log. The ticket that held it up, GND-OPS-71, is done.',
          actions: ['Move it back to To do'], sources: [{ label: 'GND-OPS-88', url: 'https://jira.example.com/browse/GND-OPS-88' }] },
        { level: 'info', title: 'Closed 6 stale tickets in SAT-BUS', text: '190, 194 and 201 were marked done in comments. 205, 207 and 209 were duplicates of SAT-BUS-188.' },
      ] } },
    { id: 'jira-3', from: 'jira', at: ago(1, 16, 3), text: 'I can close the first and unblock the second.',
      // fails: approving it fails in the demo, so the failed state can be seen.
      approval: { title: 'Close SAT-BUS-212, unblock GND-OPS-88', meta: '2 tickets in Jira · watchers get an email', state: null, fails: true,
        doing: 'Updating', done: 'Updated', notDone: 'No changes made', failed: 'Couldn\'t update. Jira didn\'t respond.', denyReply: 'OK, I\'ll leave both as they are.',
        preview: { rows: [['SAT-BUS-212', 'Close as Won\'t do'], ['GND-OPS-88', 'Move from Blocked to To do']] } } },
  ],
  telemetry: [
    { id: 'telemetry-1', from: 'telemetry', at: ago(1, 8, 30), text: 'Hi, I\'m Telemetry Watch. A few things to know:\n- I keep working while you\'re away, on my own schedule.\n- I read your data sources the same way you do, and never change them.' },
    { id: 'telemetry-2', from: 'telemetry', at: ago(1, 8, 31), text: 'I need DuckDB to read the telemetry archive. Turn it on in Edit agent, under Data sources, and I\'ll check yesterday\'s thermal vac run.' },
    { id: 'telemetry-3', new: true },
    { id: 'telemetry-4', from: 'telemetry', at: ago(1, 10, 7), text: 'I can also check in each morning on a test campaign, a ground station pass, or an anomaly you want to follow.\n\nWhere should I start?' },
  ],
  teams: [
    { id: 'teams-1', from: 'teams', at: ago(4, 12, 1), text: 'One question for you in 3 channels',
      run: { scheduled: true, findings: [
        { level: 'action', title: '@Priya asked who owns the range safety brief', text: 'Nobody has answered yet.', actions: ['Reply in #launch-ops'], sources: [{ label: 'Teams, #launch-ops' }] },
        { level: 'info', title: 'The thermal chamber is booked through Thursday', sources: [{ label: 'Teams, #thermal' }] },
      ] } },
    { id: 'teams-2', event: 'paused', at: ago(4, 14, 10) },
  ],
  contracts: [
    { id: 'contracts-1', from: 'contracts', at: ago(4, 9, 0), text: 'Couldn\'t open Vendor 7 MSA.pdf', error: 'Another program has the file open.', actions: ['Close Vendor 7 MSA.pdf so the next run can read it'], run: { scheduled: true }, took: 6300,
      calls: upTo(calls.contracts, 2, { state: 'failed', ms: 5100, output: 'PermissionError: [WinError 32] The process cannot access the file because it is being used by another process: \'C:\\Users\\riley\\Documents\\Contracts\\Vendor 7 MSA.pdf\'' }) },
  ],
  timesheet: [
    { id: 'timesheet-1', from: 'timesheet', at: ago(13, 15, 1), text: 'Your timesheet draft is ready',
      run: { scheduled: true, findings: [
        { level: 'action', title: '40 hours across 3 charge codes', text: 'Filled in from your calendar. It isn\'t submitted.', actions: ['Check the hours and submit it'] },
      ] } },
  ],
  eac: [
    { id: 'eac-1', from: 'eac', at: ago(4, 8, 5), text: 'Three control accounts are over 10% variance', calls: calls.eac, took: 7800, unseen: true,
      run: { scheduled: true, findings: [
        { level: 'action', title: 'CA 1.3.2 Avionics is at CV −14%', changed: true, text: 'It was −11% last week. The harness rework after the October test is the driver.', actions: ['Update the EAC for the rework'], sources: [{ label: 'CAM Data, 1.3.2' }] },
        { level: 'action', title: 'CA 1.4.1 Structures is at SV −11%', text: 'Panel delivery slipped two weeks.', actions: ['Write a variance explanation'], sources: [{ label: 'CAM Data, 1.4.1' }] },
        { level: 'info', title: 'CA 2.1.0 Ground SW is at CV −12%', text: 'Extra contractor hours in November. They ended this month.', sources: [{ label: 'CAM Data, 2.1.0' }] },
      ] } },
  ],
  po: [
    { id: 'po-0', from: 'po', at: ago(2, 10, 3), text: 'Two POs are past their promised date', calls: calls.po, took: 9600,
      run: { scheduled: true, findings: [
        { level: 'action', title: 'PO 45120, star tracker brackets', text: 'Vendor 12 promised them for December 12.', actions: ['Ask Vendor 12 for a new ship date'], sources: [{ label: 'PO 45120', url: 'https://procurement.example.com/po/45120' }] },
        { level: 'info', title: 'PO 45177, thermal straps', text: 'Vendor 4 promised them for December 15. They shipped yesterday.', sources: [{ label: 'PO 45177', url: 'https://procurement.example.com/po/45177' }] },
      ] } },
    { id: 'po-1', from: 'po', at: ago(1, 10, 3), text: 'The same two POs are late', calls: calls.po, took: 9100,
      run: { scheduled: true, open: [
        { level: 'action', title: 'PO 45120, star tracker brackets: no new ship date' },
        { level: 'info', title: 'PO 45177, thermal straps: shipped, not received yet' },
      ] } },
    { id: 'po-2', from: 'po', at: ago(0, 10, 3), live: true, run: { scheduled: true }, calls: calls.po, took: 9100, approval: asks.po },
  ],
  ncr: [
    { id: 'ncr-1', from: 'ncr', at: ago(0, 8, 6), text: 'One NCR now blocks a build', unseen: true,
      run: { scheduled: true, findings: [
        { level: 'info', title: 'Two NCRs closed since yesterday', text: 'NCR-2270 and NCR-2274 were both used as is.', sources: [{ label: 'Manufacturo, closed NCRs' }] },
        { level: 'urgent', title: 'NCR-2291 now blocks MO 7714', changed: true, text: 'The reaction wheel mount is out of flatness, and the build reached that step this morning.',
          actions: ['Ask Dana (MRB) for the disposition today', 'Hold MO 7714 at step 40 until it\'s in'],
          sources: [{ label: 'NCR-2291', url: 'https://manufacturo.example.com/ncr/2291' }, { label: 'Manufacturo, MO 7714' }] },
        { level: 'action', title: 'NCR-2293 has no owner', text: 'Scratched connector on the star tracker harness. It doesn\'t block anything yet.',
          actions: ['Assign someone to it'], sources: [{ label: 'NCR-2293', url: 'https://manufacturo.example.com/ncr/2293' }] },
      ], open: [
        { level: 'info', title: 'NCR-2279: waiting on re-inspection' },
        { level: 'action', title: 'NCR-2284: the supplier\'s corrective action is late' },
      ] } },
    { id: 'ncr-3', from: 'ncr', at: ago(0, 12, 0), live: true, run: { scheduled: true }, calls: upTo(calls.ncr, 2, RUNNING) },
  ],
  standup: [
    { id: 'standup-1', from: 'standup', at: ago(0, 9, 32), text: 'Standup notes saved to Team Notes', unseen: true,
      run: { scheduled: true, findings: [
        { level: 'action', title: 'The range safety brief draft is yours', text: 'You took it in this morning\'s standup. It\'s due Thursday.', actions: ['Write the draft by Thursday'], sources: [{ label: 'Team Notes', url: 'https://sharepoint.example.com/team-notes' }] },
        { level: 'info', title: 'Two actions for others', text: 'Priya tells the test team about the 1:00 PM slot. Sam receives the harness parts on Monday.' },
      ] } },
    { id: 'standup-2', from: 'standup', at: ago(0, 9, 33), text: 'Your brief outline still has last week\'s dates. I can update it.',
      approval: { title: 'Update Range Safety Brief.docx', meta: 'Changes 2 lines · keeps a backup of the original', state: null,
        doing: 'Saving', done: 'Saved', notDone: 'File not changed', failed: 'Couldn\'t save. The file is open in another program.', denyReply: 'OK, I\'ll leave the file as it is.',
        preview: { rows: [['File', 'C:\\Users\\riley\\Documents\\Launch\\Range Safety Brief.docx'], ['Draft due', 'Monday → Thursday'], ['Next review', 'Not set → Thursday 10:00 AM']] } } },
  ],
  // Manage agents: the built-in manager's chat (no agent of its own, so no name or avatar over its messages).
  manager: [
    { id: 'manager-1', from: 'me', at: ago(0, 8, 50), text: 'Set up an agent that watches for supplier delays. And make Jira Sweeper run every 2 hours on weekdays, with urgent alerts only.' },
    { id: 'manager-2', from: 'manager', at: ago(0, 8, 51), text: 'Here\'s the new agent. I\'ll create it once you approve.',
      approval: { meta: 'Flags supplier delays, Monday to Wednesday', state: null, denyReply: 'OK, I won\'t create it.',
        change: { agent: null, to: {
          name: 'Supplier Watch', icon: 'satellite', tint: 'teal',
          description: 'Watches supplier messages and contracts, and flags late deliveries.',
          instructions: 'Follow supplier updates in Teams and the contract files.\nFlag any delivery that slips more than 3 days, with the supplier, the part and the new date.\nNever contact a supplier.',
          m365: { teams: 'read_only', sharepoint: 'read_write' }, sources: ['contracts'],
          folders: [{ name: 'Suppliers', path: 'C:\\Projects\\Suppliers', access: 'read' }, { name: 'Supplier Reports', path: 'C:\\Projects\\Supplier Reports', access: 'write' }],
          auto: true, days: [1, 2, 3], every: 30, from: '07:00', until: '18:00', catchUp: true,
          task: 'Check my data sources for supplier and delivery updates. Report anything new, flag delays, and suggest next actions.',
        } } } },
    { id: 'manager-3', from: 'manager', at: ago(0, 8, 51), text: 'And here\'s the change to Jira Sweeper.',
      approval: { meta: 'Runs every 2 hours on weekdays, urgent alerts only', state: null, denyReply: 'OK, I\'ll leave Jira Sweeper as it is.',
        change: { agent: 'jira', to: { days: [1, 2, 3, 4, 5], every: 120, from: '08:00', until: '18:00', notifyLevel: 'urgent' } } } },
  ],
  'room:launch': [
    { id: 'launch-1', from: 'me', at: ago(1, 15, 12), text: 'Can the morning brief include the range safety update from now on? It lands in #launch-ops around 7 AM.' },
    { id: 'launch-2', new: true },
    { id: 'launch-3', from: 'brief', at: ago(0, 7, 35), text: 'Range safety: no changes since Monday. The next review is Thursday at 10:00 AM. I\'ll include it every weekday from now on.', took: 3200, calls: [
      call('c1', 'outlook', 'outlook_search_messages', 'Searching for range safety updates', 'Searched for range safety updates', '1 email', 1600,
        { query: 'range safety', since: 'Monday' }, { total: 1, messages: [{ id: 'm-176', from: 'Launch Ops', subject: 'Range safety: no changes', snippet: 'Next review Thursday 10:00 AM.' }] })] },
    { id: 'launch-4', from: 'brief', at: ago(0, 7, 36), text: 'The thermal vacuum test moved to 1:00 PM today. If it slips again, the harness fit check on Thursday moves with it.' },
    { id: 'launch-5', from: 'contracts', at: ago(0, 7, 40), text: 'The renewed Vendor 7 agreement changes two terms that touch the launch:\n- Lead time for brackets goes from 6 to **8 weeks**.\n- Late deliveries now carry a 2% credit.\n\nNeither affects Thursday. The brackets for the next unit should be ordered this month.' },
  ],
  'room:suppliers': [
    { id: 'suppliers-1', from: 'contracts', at: ago(13, 11, 4), text: 'Vendor 7 sent the renewed MSA. It is in the Contracts folder.' },
    { id: 'suppliers-2', from: 'me', at: ago(13, 11, 30), text: 'Thanks, I\'ll check the lead times with Ops.' },
  ],
};

// The manager's demo reply to Audit.
export const audit = {
  text: 'I checked all your agents. Four need a look.',
  card: { title: 'Audit · 10 agents', rows: [
    ['Contract Reader', 'Last run failed: Vendor 7 MSA.pdf was open in another program.'],
    ['Teams Digest', 'Schedule paused for 4 days.'],
    ['Telemetry Watch', 'Needs DuckDB, which isn\'t one of its data sources yet.'],
    ['Timesheet Helper', 'No runs in 2 weeks. Delete it, or give it a schedule?'],
  ] },
};
