// Agent guides on kvendra.dev (ISSUE-KVD-3259EB, plan DOC-KVD-401542 section 3; owner decision
// ADR-KGTM-96FDCA). The one place for the switch and the data the Codex and Antigravity guides share.
//
// AGENTS_VARIANT — same meaning in kvendra-web (/start/) and the dashboard first-run card:
//   'A'  — Antigravity is offered: /docs/antigravity/ is built and listed in the docs sidebar and
//          the sitemap.
//   'B2' — Antigravity is not offered: the word appears nowhere on the built site.
// Release checklist: set the three repos to the same value before the three merges.
export const AGENTS_VARIANT = 'A'; // 'A' | 'B2'

if (!['A', 'B2'].includes(AGENTS_VARIANT)) {
  throw new Error(`AGENTS_VARIANT must be 'A' or 'B2', got ${JSON.stringify(AGENTS_VARIANT)}`);
}

export const ANTIGRAVITY_GUIDE = AGENTS_VARIANT === 'A';

// Agent guides linked from the home page and the docs index (ISSUE-KVD-2B7520): Antigravity only
// when its guide is built. OTHER_AGENTS follows the KGTM substitution rule of DOC-KGTM-F461A8
// («Codex and Antigravity» → «Codex» in variant B).
// The blurbs are the guides' own page descriptions.
export const AGENT_GUIDES = [
  {
    href: '/docs/codex/',
    label: 'Codex CLI',
    blurb: 'Connect Codex CLI to your Kvendra knowledge base: three lines of config, the usual Kvendra sign-in and one prompt that sets up your project folder.',
  },
  ...(ANTIGRAVITY_GUIDE
    ? [
        {
          href: '/docs/antigravity/',
          label: 'Antigravity',
          blurb: 'Connect Antigravity to your Kvendra knowledge base: one entry in its MCP config, the usual Kvendra sign-in and one prompt that sets up your project folder.',
        },
      ]
    : []),
];
export const OTHER_AGENTS = ANTIGRAVITY_GUIDE ? 'Codex CLI or Antigravity' : 'Codex CLI';

// The agents Kvendra works with, as the Codex guide intro names them (ISSUE-KVD-2B7520):
// «It works with <SUPPORTED_AGENTS>.» Same rule as OTHER_AGENTS: Antigravity only in variant A.
export function supportedAgents(antigravity) {
  return antigravity ? 'Claude Code, Codex CLI and Antigravity' : 'Claude Code and Codex CLI';
}
export const SUPPORTED_AGENTS = supportedAgents(ANTIGRAVITY_GUIDE);

// The Safety section of the Antigravity guide; droppable on its own. Off: the sentence was not
// verified in the end-to-end run of 2026-12-03.
export const ANTIGRAVITY_SAFETY_LINE = false;

export const MCP_SERVER_NAME = 'kvendra-cloud';
export const MCP_URL = 'https://api.kvendra.cloud/mcp';

// The two prompts of the guides' steps 3 and 4: the ones of the kvendra.com Start page, word for
// word (ISSUE-KVD-3AF670 A8, DOC-KGTM-2B7CA8). Setup writes the Kvendra block in AGENTS.md, so the
// guides no longer carry a boot file to copy by hand.
export const SETUP_PROMPT = 'Set up Kvendra in this folder.';
export const NOTE_PROMPT =
  'Save a first note in Kvendra: what this project is, its stack, and one thing worth remembering next session. Then tell me the id of the note.';

// «Tested with», one entry per recorded run; each renders as one sentence:
//   «<agent> and the hosted Kvendra MCP, on <date>.» plus « The full experiment: <lab>.» if set.
// Adding a run is one edit: append an entry. An empty list hides the section.
export const TESTED = {
  codex: [
    {
      agent: 'Codex CLI 0.167.2',
      date: '2026-11-12',
      lab: { href: '/labs/codex-cli/', label: 'Lab 01' },
    },
    { agent: 'Codex CLI 0.173.0', date: '2026-12-03' },
  ],
  // The live Antigravity run (ISSUE-KVD-3259EB, C4).
  antigravity: [{ agent: 'Antigravity 2.37.0 (macOS)', date: '2026-12-03' }],
};

export function testedSentence(run) {
  return `${run.agent} and the hosted Kvendra MCP, on ${run.date}.`;
}
