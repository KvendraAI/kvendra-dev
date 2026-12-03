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
const GUIDE_LINE = ANTIGRAVITY_GUIDE
  ? 'Using Codex CLI or Antigravity? Connect it to your Kvendra knowledge base with its guide: Codex CLI · Antigravity.'
  : 'Using Codex CLI? Connect it to your Kvendra knowledge base with its guide: Codex CLI.';

test('switch data: guides and agent list', () => {
  expect(AGENT_GUIDES.map((g) => g.href)).toEqual(ANTIGRAVITY_GUIDE ? ['/docs/codex/', '/docs/antigravity/'] : ['/docs/codex/']);
  expect(OTHER_AGENTS).toBe(ANTIGRAVITY_GUIDE ? 'Codex CLI or Antigravity' : 'Codex CLI');
});

test('llms.txt variant A: the Antigravity block without markers, the boot-file pattern', () => {
  const a = renderLlms(TEMPLATE, true);
  expect(a).not.toContain('antigravity:start');
  expect(a).not.toContain('antigravity:end');
  expect(a).toContain('A short boot file (CLAUDE.md in Claude Code, AGENTS.md in Codex CLI and Antigravity)');
  expect(a).toContain('"serverUrl": "https://api.kvendra.cloud/mcp"');
  expect(a).toContain('https://kvendra.dev/docs/antigravity/');
  expect(a).not.toMatch(BANNED);
});

test('llms.txt variant B: no Antigravity, the substitution rule applied', () => {
  const b = renderLlms(TEMPLATE, false);
  expect(b).not.toMatch(/antigravity/i);
  expect(b).toContain('A short boot file (CLAUDE.md in Claude Code, AGENTS.md in Codex CLI)');
  expect(b).toContain('to connect Claude Code or Codex CLI to the hosted service instead');
  expect(b).toContain('codex mcp login kvendra-cloud');
  expect(b).not.toMatch(BANNED);
});

test('llms.txt served: the live variant, every agent connection', async ({ request }) => {
  const r = await request.get('/llms.txt');
  expect(r.status()).toBe(200);
  const body = await r.text();
  expect(body).toBe(renderLlms(TEMPLATE, ANTIGRAVITY_GUIDE));
  for (const s of ['claude mcp add --transport http kvendra-cloud https://api.kvendra.cloud/mcp', 'runs `/mcp`', '[mcp_servers.kvendra-cloud]', 'codex mcp login kvendra-cloud'])
    expect(body).toContain(s);
  expect(body.includes('Authenticate on `kvendra-cloud`')).toBe(ANTIGRAVITY_GUIDE);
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
