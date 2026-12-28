// Antigravity guide checks (ISSUE-KVD-3259EB, plan DOC-KVD-401542 section 3). The expected set
// follows the switch in src/data/agents.mjs:
//   'A'  — /docs/antigravity/ renders (h1, sections, the MCP config JSON, the same two prompts
//          as Codex, the approvals line, the safety line by its flag), the sidebar entry, the sitemap
//          entry, strict CSP, no overflow at 375 px.
//   'B2' — no page, no sidebar link, no sitemap entry, and no "antigravity" anywhere in dist/.
// Both: no "any MCP agent / any MCP client / every agent" wording on the agent guides.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

import {
  AGENTS_VARIANT,
  ANTIGRAVITY_GUIDE,
  ANTIGRAVITY_SAFETY_LINE,
  NOTE_PROMPT,
  SETUP_PROMPT,
  TESTED,
  testedSentence,
} from '../src/data/agents.mjs';

import { expectCodeBlocksKeepLinesWhole } from './code-blocks.mjs';

const GUIDE = '/docs/antigravity/';
const DIST = new URL('../dist/', import.meta.url).pathname;
const BANNED = /any MCP (agent|client)|every (coding )?agent|any (coding )?agent|works with every/i;

function distFiles(dir = DIST) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...distFiles(p));
    else out.push(p);
  }
  return out;
}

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

test(`the switch is a known value (${AGENTS_VARIANT})`, () => {
  expect(['A', 'B2']).toContain(AGENTS_VARIANT);
  expect(ANTIGRAVITY_GUIDE).toBe(AGENTS_VARIANT === 'A');
});

test('the switch: A is the committed value; the safety line is off; the live run is recorded', () => {
  expect(AGENTS_VARIANT).toBe('A');
  expect(ANTIGRAVITY_SAFETY_LINE).toBe(false);
  expect(TESTED.antigravity).toEqual([{ agent: 'Antigravity 2.37.0 (macOS)', date: '2026-12-03' }]);
});

test('agent guides carry no "any MCP agent / every agent" wording', async ({ page }) => {
  for (const route of ['/docs/codex/', ...(ANTIGRAVITY_GUIDE ? [GUIDE] : [])]) {
    await page.goto(route);
    expect(await page.locator('main, article').first().innerText()).not.toMatch(BANNED);
  }
});

test.describe('variant A: the Antigravity guide is built', () => {
  test.skip(!ANTIGRAVITY_GUIDE, `AGENTS_VARIANT is ${AGENTS_VARIANT}`);

  test('/docs/antigravity/ renders the guide: h1, sections, JSON, setup prompts, approvals', async ({
    page,
  }) => {
    const res = await page.goto(GUIDE);
    expect(res.status()).toBe(200);
    await expect(page.locator('article .kvd-kicker')).toHaveText('Guide');
    await expect(page.locator('article h1')).toHaveText('Use Kvendra from Antigravity');
    const h2 = (await page.locator('article h2').allTextContents()).map((t) => t.trim());
    expect(h2).toEqual([
      'You need',
      '1. Add Kvendra to Antigravity',
      '2. Sign in to Kvendra',
      '3. Set up your project folder',
      '4. Save a first note',
      '5. Start a session',
      'Approvals',
      'What is different from Claude Code',
      ...(ANTIGRAVITY_SAFETY_LINE ? ['Safety'] : []),
      ...(TESTED.antigravity.length ? ['Tested with'] : []),
    ]);

    const norm = (t) => t.replace(/\s+/g, ' ').trim();
    expect(norm(await page.locator('article h1 + p').innerText())).toBe(
      'Kvendra is a hosted knowledge base that your agents reach over MCP. This page connects Antigravity to your Kvendra knowledge base.',
    );
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toBe(
      'Connect Antigravity to your Kvendra knowledge base: one entry in its MCP config, the usual Kvendra sign-in and one prompt that sets up your project folder.',
    );
    expect(
      norm(await page.locator('article h2:has-text("5. Start a session") + p').innerText()),
    ).toBe(
      'Ask Antigravity to follow AGENTS.md and start the session.',
    );
    expect(await page.locator('article').innerText()).not.toMatch(
      /cloud pipeline|you use from Claude Code|Claude Code reads/,
    );

    const step1 = page.locator('article h2:has-text("1. Add Kvendra to Antigravity") + p');
    await expect(step1.locator('code').first()).toHaveText('~/.gemini/config/mcp_config.json');
    expect(await step1.innerText()).toContain('add this entry');

    // The JSON block is the only one marked to break long lines; its text stays exact.
    await expect(page.locator('article pre[data-break-long-lines]')).toHaveCount(1);
    expect(await page.locator('article pre[data-break-long-lines] code').textContent()).toBe(
      JSON.stringify(
        { mcpServers: { 'kvendra-cloud': { serverUrl: 'https://api.kvendra.cloud/mcp' } } },
        null,
        2,
      ),
    );
    const json = await page.locator('article pre').nth(0).innerText();
    expect(JSON.parse(json)).toEqual({
      mcpServers: { 'kvendra-cloud': { serverUrl: 'https://api.kvendra.cloud/mcp' } },
    });
    await expect(page.locator('article')).toContainText('Then restart Antigravity.');
    expect(
      norm(await page.locator('article h2:has-text("2. Sign in to Kvendra") + p').innerText()),
    ).toBe(
      'In Antigravity, open Plugins → Installed → MCP Servers (the page is titled Customizations) and choose Authenticate on kvendra-cloud. Sign in the same way you signed up. The browser then shows a code: paste it into Antigravity and choose Submit.',
    );
    // Claims the live run of 2026-12-03 did not verify stay out.
    expect(await page.locator('article').innerText()).not.toMatch(
      /No token to copy|reads this file when it starts|calls help with the bootstrap|guide the agent instead|and the boot sequence/,
    );

    // Same two prompts as the Codex guide and the kvendra.com Start page.
    await expect(page.locator('article pre.kvd-antigravity__prompt')).toHaveText([SETUP_PROMPT, NOTE_PROMPT]);
    expect(norm(await page.locator('article pre.kvd-antigravity__prompt + p').first().innerText())).toBe(
      'Kvendra links the folder to one of your projects or creates a new one. If it is not clear which, it asks you. Antigravity then adds a short block to AGENTS.md that loads the project at the start of each session. Your own lines stay yours.',
    );

    await expect(page.locator('article h2:has-text("Approvals") + p')).toHaveText(
      'Antigravity asks you before each Kvendra call.',
    );

    const safety = page.locator('article .kvd-antigravity__safety');
    if (ANTIGRAVITY_SAFETY_LINE) {
      expect((await safety.innerText()).replace(/\s+/g, ' ').trim()).toBe(
        "Kvendra's protection hook runs only in Claude Code. If Antigravity can run terminal commands, keep it asking for your review first.",
      );
    } else {
      await expect(safety).toHaveCount(0);
    }

    const tested = (await page.locator('article .kvd-antigravity__tested').allInnerTexts()).map(
      (t) => t.replace(/\s+/g, ' ').trim(),
    );
    expect(tested).toEqual(
      TESTED.antigravity.map(
        (run) => testedSentence(run) + (run.lab ? ` The full experiment: ${run.lab.label}.` : ''),
      ),
    );

    // No promise of skills or workflows for Antigravity: "skill" only in the Claude Code line.
    const text = await page.locator('article').innerText();
    for (const line of text.split('\n')) {
      if (/skill|workflow/i.test(line)) expect(line).toMatch(/^Only in Claude Code:/);
    }
    // Not part of this guide: the lab's bridge, model names, guard hook.
    expect(text).not.toMatch(/mcp-remote|gemini-\d|Gemini \d|guard\.mjs|guard hook/i);

    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(new URL(canonical).pathname).toBe(GUIDE);
  });

  test('the docs sidebar links to the guide and marks it current', async ({ page }) => {
    await page.goto('/docs/');
    await expect(page.locator(`nav.kvd-docs__sidebar a[href="${GUIDE}"]`)).toHaveText(
      'Antigravity',
    );
    await page.goto(GUIDE);
    await expect(page.locator(`nav.kvd-docs__sidebar a[href="${GUIDE}"]`)).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('/docs/antigravity/ is in the sitemap', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain(`<loc>https://kvendra.dev${GUIDE}</loc>`);
  });

  test('/docs/antigravity/ raises 0 CSP violations under a strict script policy', async ({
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

  test('/docs/antigravity/ code blocks keep URLs and tokens whole at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(GUIDE, { waitUntil: 'networkidle' });
    await expectCodeBlocksKeepLinesWhole(page);
  });

  test('/docs/antigravity/ has no horizontal overflow at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(GUIDE, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  // Screenshots for review (only with KVD_SHOTS=1): 1440x900 and 375x812, full page.
  test('screenshots of /docs/antigravity/', async ({ page }) => {
    test.skip(!process.env.KVD_SHOTS, 'set KVD_SHOTS=1 to take screenshots');
    const dir = process.env.KVD_SHOTS_DIR || 'test-results/shots';
    mkdirSync(dir, { recursive: true });
    for (const [w, h] of [
      [1440, 900],
      [375, 812],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(GUIDE, { waitUntil: 'networkidle' });
      await page.screenshot({ path: `${dir}/docs-antigravity-${w}.png`, fullPage: true });
    }
  });
});

test.describe('variant B2: no Antigravity anywhere on the site', () => {
  test.skip(ANTIGRAVITY_GUIDE, `AGENTS_VARIANT is ${AGENTS_VARIANT}`);

  test('/docs/antigravity/ is not built and not served', async ({ request }) => {
    expect((await request.get(GUIDE)).status()).toBe(404);
  });

  test('no sidebar link and no sitemap entry', async ({ page, request }) => {
    await page.goto('/docs/');
    await expect(page.locator(`a[href="${GUIDE}"]`)).toHaveCount(0);
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toMatch(/antigravity/i);
  });

  test('dist/ has no "antigravity" in any file', () => {
    const hits = distFiles().filter((f) => /antigravity/i.test(readFileSync(f, 'latin1')));
    expect(hits).toEqual([]);
  });
});
