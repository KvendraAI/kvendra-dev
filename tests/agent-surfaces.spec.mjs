// Agent surfaces on kvendra.dev (ISSUE-KVD-2B7520, ISSUE-KVD-6E8190). Follows the switch in
// src/data/agents.mjs: the home page and the docs index link the Codex guide and, only when
// ANTIGRAVITY_GUIDE, the Antigravity guide; llms.txt is rendered from its template by the same
// switch (both variants checked here, the live one also over HTTP).
import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { AGENT_GUIDES, ANTIGRAVITY_GUIDE, OTHER_AGENTS } from '../src/data/agents.mjs';
import { renderLlms } from '../src/data/llms.mjs';

const TEMPLATE = readFileSync(new URL('../src/pages/_llms/llms.template.txt', import.meta.url), 'utf8');
const BANNED = /any MCP (agent|client)|every (coding )?agent|all agents|any (coding )?agent|works with every/i;
// The /start/ texts on kvendra.com (kvendra-web src/data/start-agents.mjs), word for word: the
// llms.txt hosted section repeats them (same texts, same commands, same JSON).
const SETUP_PROMPT = 'Set up Kvendra in this folder.';
const NOTE_PROMPT = 'Save a first note in Kvendra: what this project is, its stack, and one thing worth remembering next session. Then tell me the id of the note.';
const setupStep = (file) =>
  `Set up this folder. Paste this prompt:

\`\`\`
${SETUP_PROMPT}
\`\`\`

   Kvendra links the folder to one of your projects or creates a new one. If it is not clear which, it asks you. Your agent then adds a short block to ${file} that loads the project at the start of each session. Your own lines stay yours.`;
const NOTE_STEP = `Save a first note:

\`\`\`
${NOTE_PROMPT}
\`\`\``;
const START_STEPS = {
  claude: [
    'Add Kvendra to Claude Code. In a terminal, from your project folder:',
    'claude mcp add --transport http kvendra-cloud https://api.kvendra.cloud/mcp',
    'Sign in once. Start Claude Code, run /mcp, choose kvendra-cloud and sign in the same way you signed up.',
    setupStep('CLAUDE.md'),
    NOTE_STEP,
    'In Claude Code, the Kvendra plugin adds one-command workflows:',
    '/plugin marketplace add KvendraAI/kvendra-skills\n/plugin install kvendra-skills@kvendra-marketplace',
  ],
  codex: [
    'Add Kvendra to Codex. In ~/.codex/config.toml (on Windows, %USERPROFILE%\\.codex\\config.toml):',
    '[mcp_servers.kvendra-cloud]\nurl = "https://api.kvendra.cloud/mcp"',
    'codex mcp login kvendra-cloud',
    'Your browser opens the Kvendra sign-in. Sign in the same way you signed up.',
    setupStep('AGENTS.md'),
    `${NOTE_STEP}\n\n   Codex asks you to approve each Kvendra call.`,
  ],
  antigravity: [
    'Add Kvendra to Antigravity. In ~/.gemini/config/mcp_config.json, then restart Antigravity:',
    JSON.stringify({ mcpServers: { 'kvendra-cloud': { serverUrl: 'https://api.kvendra.cloud/mcp' } } }, null, 2),
    'Sign in once. In Antigravity, open Plugins → Installed → MCP Servers (the page is titled Customizations) and choose Authenticate on kvendra-cloud. Sign in the same way you signed up. The browser then shows a code: paste it into Antigravity and choose Submit.',
    `${NOTE_STEP}\n\n   Antigravity asks before each Kvendra call.`,
  ],
};
const GUIDE_LINE = ANTIGRAVITY_GUIDE
  ? 'Using Codex CLI or Antigravity? Connect it to your Kvendra knowledge base with its guide: Codex CLI · Antigravity.'
  : 'Using Codex CLI? Connect it to your Kvendra knowledge base with its guide: Codex CLI.';

test('switch data: guides and agent list', () => {
  expect(AGENT_GUIDES.map((g) => g.href)).toEqual(ANTIGRAVITY_GUIDE ? ['/docs/codex/', '/docs/antigravity/'] : ['/docs/codex/']);
  expect(OTHER_AGENTS).toBe(ANTIGRAVITY_GUIDE ? 'Codex CLI or Antigravity' : 'Codex CLI');
});

test('llms.txt variant A: the Antigravity block without markers, the setup block sentence', () => {
  const a = renderLlms(TEMPLATE, true);
  expect(a).not.toContain('antigravity:start');
  expect(a).not.toContain('antigravity:end');
  expect(a).toContain('Setup adds a short block (in CLAUDE.md in Claude Code, in AGENTS.md in Codex CLI and Antigravity)');
  expect(a).toContain('"serverUrl": "https://api.kvendra.cloud/mcp"');
  expect(a).toContain('https://kvendra.dev/docs/antigravity/');
  expect(a).not.toMatch(BANNED);
});

test('llms.txt variant B: no Antigravity, the substitution rule applied', () => {
  const b = renderLlms(TEMPLATE, false);
  expect(b).not.toMatch(/antigravity/i);
  expect(b).toContain('Setup adds a short block (in CLAUDE.md in Claude Code, in AGENTS.md in Codex CLI)');
  expect(b).toContain('to connect Claude Code or Codex CLI to the hosted service instead');
  expect(b).toContain('codex mcp login kvendra-cloud');
  expect(b).not.toMatch(BANNED);
});

test('llms.txt served: the live variant, every agent connection', async ({ request }) => {
  const r = await request.get('/llms.txt');
  expect(r.status()).toBe(200);
  const body = await r.text();
  expect(body).toBe(renderLlms(TEMPLATE, ANTIGRAVITY_GUIDE));
  for (const s of [...START_STEPS.claude, ...START_STEPS.codex]) expect(body).toContain(s);
  for (const s of START_STEPS.antigravity) expect(body.includes(s)).toBe(ANTIGRAVITY_GUIDE);
});

for (const route of ['/', '/docs/']) {
  test(`${route} links the agent guides of the live variant`, async ({ page }) => {
    await page.goto(route);
    const line = page.locator('[data-agent-guides]');
    await expect(line).toHaveCount(1);
    expect((await line.innerText()).replace(/\s+/g, ' ').trim()).toBe(GUIDE_LINE);
    expect(await line.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual(AGENT_GUIDES.map((g) => g.href));
    if (!ANTIGRAVITY_GUIDE) expect(await page.locator('main').innerText()).not.toMatch(/antigravity/i);
  });
}

test('/docs/ "Start here" lists one entry per agent guide', async ({ page }) => {
  await page.goto('/docs/');
  const start = page.locator('section', { has: page.getByRole('heading', { name: 'Start here' }) });
  for (const g of AGENT_GUIDES) {
    const li = start.locator('li', { has: page.locator(`a[href="${g.href}"]`) });
    await expect(li).toHaveCount(1);
    await expect(li).toContainText(`Use Kvendra from ${g.label} — ${g.blurb}`);
  }
});
