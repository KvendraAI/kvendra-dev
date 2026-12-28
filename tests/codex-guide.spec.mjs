// Codex CLI guide checks (ISSUE-KVD-DEV-468ED4; copy DOC-KGTM-3585F8 §B; setup steps of
// ISSUE-KVD-3AF670 A8). /docs/codex/ renders the h1, the TOML block, the setup and first-note
// prompts, the Lab 01 link; the sidebar entry; CSP; 375 px.
// ISSUE-KVD-3259EB: the Windows config path in step 1 and «Tested with» from src/data/agents.mjs.
// ISSUE-KVD-2B7520: the intro's «It works with …» follows the switch (SUPPORTED_AGENTS).
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import {
  ANTIGRAVITY_GUIDE,
  NOTE_PROMPT,
  SETUP_PROMPT,
  SUPPORTED_AGENTS,
  supportedAgents,
  TESTED,
  testedSentence,
} from '../src/data/agents.mjs';

import { expectCodeBlocksKeepLinesWhole } from './code-blocks.mjs';

const GUIDE = '/docs/codex/';

async function strictCsp(request) {
  const home = await (await request.get('/')).text();
  const hashes = [...home.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attrs]) => !/application\/ld\+json/.test(attrs))
    .map(([, , body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);
  return (
    `default-src 'self'; script-src 'self' ${hashes.join(' ')}; style-src 'self' 'unsafe-inline'; ` +
    "img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'"
  );
}

// ISSUE-KVD-2B7520: the intro's agent list follows AGENTS_VARIANT (both variants pinned here).
test('intro agent list: variant A names Antigravity, variant B2 does not', () => {
  expect(supportedAgents(true)).toBe('Claude Code, Codex CLI and Antigravity');
  expect(supportedAgents(false)).toBe('Claude Code and Codex CLI');
  expect(SUPPORTED_AGENTS).toBe(supportedAgents(ANTIGRAVITY_GUIDE));
  for (const v of [true, false]) {
    expect(supportedAgents(v)).not.toMatch(/any MCP agent|every agent|all agents/i);
  }
});

test('/docs/codex/ renders the guide: h1, sections, TOML, setup prompts and the Lab 01 link', async ({
  page,
}) => {
  await page.goto(GUIDE);
  await expect(page.locator('article .kvd-kicker')).toHaveText('Guide');
  await expect(page.locator('article h1')).toHaveText('Use Kvendra from Codex CLI');
  const h2 = (await page.locator('article h2').allTextContents()).map((t) => t.trim());
  expect(h2).toEqual([
    'You need',
    '1. Add Kvendra to Codex',
    '2. Sign in to Kvendra',
    '3. Set up your project folder',
    '4. Save a first note',
    '5. Start a session',
    'Approvals',
    'What is different from Claude Code',
    'Safety',
    'Tested with',
  ]);

  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  expect(norm(await page.locator('article h1 + p').innerText())).toBe(
    `Kvendra is a hosted knowledge base that your agents reach over MCP. It works with ${SUPPORTED_AGENTS}. This page connects Codex CLI to your Kvendra knowledge base.`,
  );
  expect(await page.locator('meta[name="description"]').getAttribute('content')).toBe(
    'Connect Codex CLI to your Kvendra knowledge base: three lines of config, the usual Kvendra sign-in and one prompt that sets up your project folder.',
  );
  expect(norm(await page.locator('article h2:has-text("5. Start a session") + p').innerText())).toBe(
    'Ask Codex to start the session. It calls help with the bootstrap topic, loads your project, roadmaps, recent releases and open issues, and works from there. A decision it records lands in your knowledge base; if you also use Claude Code, it reads the same one.',
  );
  const article = await page.locator('article').innerText();
  expect(article).not.toMatch(/cloud pipeline|you use from Claude Code|Claude Code reads/);
  expect(norm(await page.locator('article h2:has-text("What is different") + ul li').nth(1).innerText())).toBe(
    'Native only in Claude Code: skills such as /kvendra and /new-feature, hooks, and subagent pipelines. In Codex, the AGENTS.md and the procedures stored in your knowledge base guide the agent instead.',
  );

  const step1 = page.locator('article h2:has-text("1. Add Kvendra to Codex") + p');
  expect((await step1.innerText()).replace(/\s+/g, ' ').trim()).toBe(
    'In ~/.codex/config.toml (on Windows, %USERPROFILE%\\.codex\\config.toml):',
  );
  await expect(step1.locator('code')).toHaveText([
    '~/.codex/config.toml',
    '%USERPROFILE%\\.codex\\config.toml',
  ]);

  const toml = await page.locator('article pre').nth(0).innerText();
  expect(toml).toContain('[mcp_servers.kvendra-cloud]');
  expect(toml).toContain('url = "https://api.kvendra.cloud/mcp"');

  // Steps 3 and 4: the two prompts of the kvendra.com Start page, word for word.
  expect(SETUP_PROMPT).toBe('Set up Kvendra in this folder.');
  expect(NOTE_PROMPT).toBe('Save a first note in Kvendra: what this project is, its stack, and one thing worth remembering next session. Then tell me the id of the note.');
  await expect(page.locator('article pre.kvd-codex__prompt')).toHaveText([SETUP_PROMPT, NOTE_PROMPT]);
  expect(norm(await page.locator('article pre.kvd-codex__prompt + p').first().innerText())).toBe(
    'Kvendra links the folder to one of your projects or creates a new one. If it is not clear which, it asks you. Codex then adds a short block to AGENTS.md that loads the project at the start of each session. Your own lines stay yours.',
  );
  await expect(page.locator('article')).toContainText('In a read-only sandbox, Codex also asks you before it edits');

  await expect(page.locator('article a[href="/labs/codex-cli/"]')).toHaveText('Lab 01');
  const tested = (await page.locator('article .kvd-codex__tested').allInnerTexts()).map((t) =>
    t.replace(/\s+/g, ' ').trim(),
  );
  expect(tested).toEqual(
    TESTED.codex.map(
      (run) =>
        testedSentence(run) + (run.lab ? ` The full experiment: ${run.lab.label}.` : ''),
    ),
  );
  // The Lab 01 run, then the 2026-12-03 run (no lab).
  expect(tested[0]).toBe(
    'Codex CLI 0.167.2 and the hosted Kvendra MCP, on 2026-11-12. The full experiment: Lab 01.',
  );
  expect(tested[1]).toBe('Codex CLI 0.173.0 and the hosted Kvendra MCP, on 2026-12-03.');
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(new URL(canonical).pathname).toBe(GUIDE);
});

test('the docs sidebar links to the guide and marks it current', async ({ page }) => {
  await page.goto('/docs/');
  await expect(page.locator(`nav.kvd-docs__sidebar a[href="${GUIDE}"]`)).toHaveCount(1);
  await page.goto(GUIDE);
  await expect(page.locator(`nav.kvd-docs__sidebar a[href="${GUIDE}"]`)).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('/docs/codex/ is in the sitemap', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain(`<loc>https://kvendra.dev${GUIDE}</loc>`);
});

test('/docs/codex/ raises 0 CSP violations under a strict script policy', async ({
  page,
  request,
}) => {
  const CSP = await strictCsp(request);
  await page.route('**/*', async (route_) => {
    const req = route_.request();
    if (req.resourceType() !== 'document') return route_.continue();
    const res = await route_.fetch();
    await route_.fulfill({
      response: res,
      headers: { ...res.headers(), 'content-security-policy': CSP },
    });
  });
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      window.__cspViolations.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  await page.goto(GUIDE, { waitUntil: 'networkidle' });
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
});

test('/docs/codex/ code blocks keep URLs and tokens whole at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(GUIDE, { waitUntil: 'networkidle' });
  await expectCodeBlocksKeepLinesWhole(page);
});

test('/docs/codex/ has no horizontal overflow at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(GUIDE, { waitUntil: 'networkidle' });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

// Screenshots for review (only with KVD_SHOTS=1): 1440x900 and 375x812, full page.
test('screenshots of /docs/codex/', async ({ page }) => {
  test.skip(!process.env.KVD_SHOTS, 'set KVD_SHOTS=1 to take screenshots');
  const dir = process.env.KVD_SHOTS_DIR || 'test-results/shots';
  mkdirSync(dir, { recursive: true });
  for (const [w, h] of [
    [1440, 900],
    [375, 812],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(GUIDE, { waitUntil: 'networkidle' });
    await page.screenshot({ path: `${dir}/docs-codex-${w}.png`, fullPage: true });
  }
});
