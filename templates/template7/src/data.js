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
    sources: ['contracts'], folders: [{ name: 'Contracts', path: '~/Documents/Contracts', access: 'read' }],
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
    id: 'po', name: 'PO Chaser', icon: 'ringed', tint: 'ink', status: 'idle',
    description: 'Finds late purchase orders for your parts and drafts the expedite note to the supplier.',
    instructions: 'Each weekday, check open POs for my programs. For any past its promised date, draft a polite expedite email to the supplier contact. Never send without my OK.',
    auto: true, days: [1, 2, 3, 4, 5], every: 1440, from: '10:00', until: '11:00', last: ago(0, 10, 0),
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
    m365: { teams: 'read_only', sharepoint: 'read_write' }, sources: [],
  },
];

export const rooms = [
  { id: 'launch', name: 'Launch readiness', theme: 'Track everything that could hold up the launch and flag it early.', members: ['brief'], model: '', hops: 10, unread: 3 },
  { id: 'suppliers', name: 'Supplier follow-ups', theme: 'Keep supplier contracts, renewals and lead times on track.', members: ['contracts'], model: '', hops: 10, unread: 0 },
];

// Thread keys: agent id or `room:<id>`. `from` is 'me' or an agent id.
// Rows: { event }, { new } (unread divider), a message, or a time-only { at } (a new chat). Each has an `id`. `at` is ms;
// the chat draws a time header wherever an hour has passed since the row before (Conversation.js).
// event: started | stopped (with names, in a room, and next, the run still to come) | paused | resumed. Its words are eventText in Conversation.js.
// Message text: blank line = new paragraph, lines starting "- " = bullets, @Name = mention. Plain text only.
// A message can carry one extra: card (result rows), checks (done items), approval, connect, or error: true.
// The manager's approvals carry change: { agent: its id, or null for a new one, to: only the changed fields, named as in AgentSheet.js }.
// Their title and rows come from it (AgentChange.js), so the card can't differ from what Approve does.
export const threads = {
  brief: [
    { id: 'brief-1', from: 'brief', at: ago(0, 7, 34), text: 'Your inbox and calendar for Wednesday, December 10. Two items need a reply before noon.',
      card: { title: 'Needs a reply today', rows: [
        ['Thermal vacuum test', 'Ops moved the slot to 1:00 PM. Confirm with the test team.'],
        ['PO 44817 approval', 'Finance is waiting on your sign-off.'],
        ['Design review notes', '3 open actions assigned to you, due Friday.'],
      ] } },
    { id: 'brief-2', from: 'me', at: ago(0, 7, 40), text: 'Draft the reply to Ops confirming 1:00 PM.' },
    { id: 'brief-3', from: 'brief', at: ago(0, 7, 41), text: 'Here it is. I\'ll send it from your Outlook once you say so.',
      approval: { title: 'Reply to Ops scheduling', meta: 'Confirms the 1:00 PM thermal vac slot · 3 recipients', state: null,
        doing: 'Sending', done: 'Sent', notDone: 'Not sent', failed: 'Couldn\'t send. Outlook didn\'t respond.', denyReply: 'OK, I won\'t send it.',
        preview: {
          rows: [['To', 'Ops Scheduling (3 people)'], ['Subject', 'RE: Thermal vac slot moved to 1:00 PM']],
          body: 'Hi all,\n\nConfirming the thermal vacuum test at 1:00 PM today. Please let the test team know.\n\nThanks',
        } } },
    { id: 'brief-4', event: 'started', at: ago(0, 9, 15) },
  ],
  jira: [
    { id: 'jira-1', from: 'jira', at: ago(1, 16, 2), text: 'Closed 6 stale tickets in SAT-BUS.',
      checks: [['SAT-BUS-190, 194, 201', 'marked Done in comments'], ['SAT-BUS-205, 207, 209', 'duplicates of SAT-BUS-188']] },
    { id: 'jira-2', from: 'jira', at: ago(1, 16, 2), text: 'Two need your call.',
      card: { title: 'Needs a decision', rows: [
        ['SAT-BUS-212', 'Harness rework: no update since Oct 30, owner left the team.'],
        ['GND-OPS-88', 'Antenna calibration log: marked blocked, blocker resolved.'],
      ] } },
    { id: 'jira-3', from: 'jira', at: ago(1, 16, 3), text: 'I can close the first and unblock the second.',
      // failsOnce: the demo's first try fails, so the failed state can be seen; Try again succeeds.
      approval: { title: 'Close SAT-BUS-212, unblock GND-OPS-88', meta: '2 tickets in Jira · watchers get an email', state: null, failsOnce: true,
        doing: 'Updating', done: 'Updated', notDone: 'No changes made', failed: 'Couldn\'t update. Jira didn\'t respond.', denyReply: 'OK, I\'ll leave both as they are.',
        preview: { rows: [['SAT-BUS-212', 'Close as Won\'t do'], ['GND-OPS-88', 'Move from Blocked to To do']] } } },
  ],
  telemetry: [
    { id: 'telemetry-1', from: 'telemetry', at: ago(1, 8, 30), text: 'Hi, I\'m Telemetry Watch. A few things to know:\n- I keep working while you\'re away, on my own schedule.\n- I read your data sources the same way you do, and never change them.' },
    { id: 'telemetry-2', from: 'telemetry', at: ago(1, 8, 31), text: 'Connect DuckDB so I can read the telemetry archive, and I\'ll check yesterday\'s thermal vac run right away.',
      connect: { source: 'duckdb', name: 'DuckDB', desc: 'Let Telemetry Watch query the telemetry archive', note: 'Read only. To disconnect, uncheck it in Edit agent, under Data sources.' } },
    { id: 'telemetry-3', new: true },
    { id: 'telemetry-4', from: 'telemetry', at: ago(1, 10, 7), text: 'I can also check in each morning on a test campaign, a ground station pass, or an anomaly you want to follow.\n\nWhere should I start?' },
  ],
  teams: [
    { id: 'teams-1', from: 'teams', at: ago(4, 12, 1), text: 'Digest of 3 channels:\n- #thermal: the chamber is booked through Thursday.\n- #launch-ops: @Priya asked who owns the range safety brief.\n- #program-office: nothing new for you.' },
    { id: 'teams-2', event: 'paused', at: ago(4, 14, 10) },
  ],
  contracts: [
    { id: 'contracts-1', from: 'contracts', at: ago(4, 9, 0), error: true, text: 'Couldn\'t open Vendor 7 MSA.pdf. Another program has the file open. Close it and press Run again.' },
  ],
  timesheet: [
    { id: 'timesheet-1', from: 'timesheet', at: ago(13, 15, 1), text: 'Your timesheet draft is ready: 40 hours across 3 charge codes. It is not submitted.' },
  ],
  eac: [
    { id: 'eac-1', from: 'eac', at: ago(4, 8, 5), text: 'Three control accounts are more than 10% off their EAC this week.',
      card: { title: 'Over 10% variance', rows: [
        ['CA 1.3.2 Avionics', 'CV −14%: harness rework after the October test.'],
        ['CA 1.4.1 Structures', 'SV −11%: panel delivery slipped two weeks.'],
        ['CA 2.1.0 Ground SW', 'CV −12%: extra contractor hours in November.'],
      ] } },
  ],
  po: [
    { id: 'po-1', from: 'po', at: ago(0, 10, 3), text: 'Two POs for your programs are past their promised date.',
      card: { title: 'Late POs', rows: [
        ['PO 45120', 'Star tracker brackets, Vendor 12: promised Dec 12.'],
        ['PO 45177', 'Thermal straps, Vendor 4: promised Dec 15.'],
      ] } },
    { id: 'po-2', from: 'po', at: ago(0, 10, 4), text: 'I drafted an expedite note to Vendor 12 for the brackets. I\'ll send it from your Outlook once you say so.',
      approval: { title: 'Expedite PO 45120 with Vendor 12', meta: 'Asks for a new ship date · 1 recipient', state: null,
        doing: 'Sending', done: 'Sent', notDone: 'Not sent', failed: 'Couldn\'t send. Outlook didn\'t respond.', denyReply: 'OK, I won\'t send it.',
        preview: {
          rows: [['To', 'Vendor 12 Order Desk'], ['Subject', 'PO 45120: request for updated ship date']],
          body: 'Hello,\n\nPO 45120 for the star tracker brackets was promised for December 12. Could you share an updated ship date?\n\nThank you',
        } } },
  ],
  ncr: [
    { id: 'ncr-1', from: 'ncr', at: ago(0, 8, 6), text: 'One new NCR blocks a build.',
      card: { title: 'Blocking NCRs', rows: [['NCR-2291', 'Reaction wheel mount, out of flatness. Blocks MO 7714. Owner: Dana (MRB).']] } },
    { id: 'ncr-2', event: 'started', at: ago(0, 12, 0) },
  ],
  standup: [
    { id: 'standup-1', from: 'standup', at: ago(0, 9, 32), text: 'Notes from today\'s standup are saved to Team Notes in SharePoint.\n- Thermal vac slot moved to 1:00 PM. Owner: Priya.\n- Range safety brief draft due Thursday. Owner: you.\n- Harness rework parts arrive Monday. Owner: Sam.' },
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
    { id: 'launch-3', from: 'brief', at: ago(0, 7, 35), text: 'Range safety: no changes since Monday. The next review is Thursday at 10:00 AM. I\'ll include it every weekday from now on.' },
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
    ['Telemetry Watch', 'Asked for DuckDB, which isn\'t connected yet.'],
    ['Timesheet Helper', 'No runs in 2 weeks. Delete it, or give it a schedule?'],
  ] },
};

// Activity: agent results, newest first. unread: you haven't opened it or its agent's chat yet (counts in the sidebar).
// msg: id of the message in the agent's thread that asks for something or failed; the row's tag follows it (itemState in ui.js).
export const activity = [
  { id: 'a8', agent: 'po', at: ago(0, 10, 4), title: 'Expedite note to Vendor 12', msg: 'po-2', unread: true },
  { id: 'a11', agent: 'po', at: ago(0, 10, 3), title: 'Two POs are past their promised date', unread: true },
  { id: 'a9', agent: 'standup', at: ago(0, 9, 32), title: 'Standup notes saved to Team Notes', unread: true },
  { id: 'a1', agent: 'brief', at: ago(0, 7, 34), title: 'Two items need a reply before noon' },
  { id: 'a2', agent: 'brief', at: ago(0, 7, 41), title: 'Reply to Ops', msg: 'brief-3' },
  { id: 'a3', agent: 'jira', at: ago(1, 16, 2), title: 'Closed 6 stale tickets, 2 need your call', msg: 'jira-3', unread: true },
  { id: 'a7', agent: 'telemetry', at: ago(1, 8, 31), title: 'Wants to connect DuckDB', msg: 'telemetry-2' },
  { id: 'a4', agent: 'contracts', at: ago(4, 9, 0), title: 'Couldn\'t open Vendor 7 MSA.pdf', msg: 'contracts-1', unread: true },
  { id: 'a5', agent: 'teams', at: ago(4, 12, 1), title: 'Digest of 3 channels' },
  { id: 'a10', agent: 'eac', at: ago(4, 8, 5), title: '3 control accounts over 10% variance' },
  { id: 'a6', agent: 'timesheet', at: ago(13, 15, 1), title: 'Timesheet draft ready, 40 hours' },
];
