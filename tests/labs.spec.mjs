// Labs section checks (ISSUE-KVD-DEV-983CE9; spec ISSUE-KVD-DEV-6EC74D; copy DOC-KGTM-3585F8 §C).
// Lab 02 (ISSUE-KVD-DEV-150C72; copy DOC-KGTM-CF2CE1 v3): second card, partial, no table.
// Lab 02 update 2026-11-17 (ISSUE-KVD-DEV-57A74E; copy DOC-KGTM-6D1913): "updated" date, new section.
// Lab 03 (ISSUE-KVD-78ED50; copy DOC-KGTM-FE4C66): newest card, works, two tables, ### subsections.
// /labs/ listing (cards, search, chips, aria-live count, no-JS fallback), the Lab 01 page
// (8 headings in order, table, curly quotes, TechArticle JSON-LD), the "Labs" nav entry,
// CSP and 375 px overflow.
import { createHash } from 'node:crypto';

import { expect, test } from '@playwright/test';

const LAB = '/labs/codex-cli/';
const TITLE = 'Kvendra from Codex CLI';
const RESULT =
  'Codex CLI connected, bootstrapped from a 30-line AGENTS.md and wrote decisions to the knowledge base.';
const LAB2 = '/labs/docker-ollama/';
const TITLE2 = 'Kvendra Platform with Docker and Ollama';
const RESULT2 =
  'The self-hosted engine, Ollama and a local agent connected. An 8B model on a laptop CPU was too slow for the agent; the full stack and embeddings work on a CPU.';
const VERSIONS2 =
  'Ollama 0.24.0 · Llama 3.1 8B · mxbai-embed-large · Kvendra Platform 0.1.0-alpha.2';
const LAB3 = '/labs/hosted-engine-counters/';
const TITLE3 = 'The hosted engine in production: 10 hours of counters';
const RESULT3 =
  '9,052 requests in 10 h 39 min of real traffic: 1 server error, a median response time of 71 ms and 139 requests in the busiest minute.';
const VERSIONS3 = 'Kvendra hosted engine 0.71.4';

// A strict script policy applied to the served HTML: scripts from 'self' only, no third-party
// origin, and no inline script except the ones the home page already ships site-wide (allowed by
// hash). Any new inline or third-party script on the Labs pages raises a securitypolicyviolation.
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

test.describe('/labs/ listing', () => {
  test('renders three cards, newest first: Lab 03, Lab 01, then Lab 02', async ({ page }) => {
    await page.goto('/labs/');
    await expect(page.locator('h1')).toHaveText('Labs');
    const cards = page.locator('a.kvd-lab');
    await expect(cards).toHaveCount(3);

    const card3 = cards.first();
    await expect(card3).toHaveAttribute('href', LAB3);
    await expect(card3.locator('.kvd-lab__title')).toHaveText(TITLE3);
    await expect(card3.locator('.kvd-lab__status')).toHaveText('works');
    await expect(card3.locator('.kvd-lab__date')).toHaveText('2026-12-04');
    await expect(card3.locator('.kvd-lab__result')).toHaveText(RESULT3);
    await expect(card3.locator('.kvd-lab__versions')).toHaveText(VERSIONS3);
    await expect(card3.locator('.kvd-lab__updated')).toHaveCount(0);
    await expect(card3).toContainText('LAB 03');

    const card = cards.nth(1);
    await expect(card).toHaveAttribute('href', LAB);
    await expect(card.locator('.kvd-lab__title')).toHaveText(TITLE);
    await expect(card.locator('.kvd-lab__status')).toHaveText('works');
    await expect(card.locator('.kvd-lab__date')).toHaveText('2026-11-12');
    await expect(card.locator('.kvd-lab__result')).toHaveText(RESULT);
    await expect(card.locator('.kvd-lab__versions')).toHaveText('Codex CLI 0.167.2');
    await expect(card.locator('.kvd-lab__updated')).toHaveCount(0);
    await expect(card).toContainText('LAB 01');

    const card2 = cards.nth(2);
    await expect(card2).toHaveAttribute('href', LAB2);
    await expect(card2.locator('.kvd-lab__title')).toHaveText(TITLE2);
    await expect(card2.locator('.kvd-lab__status')).toHaveText('partial');
    await expect(card2.locator('.kvd-lab__date')).toHaveText('2026-05-21');
    await expect(card2.locator('.kvd-lab__result')).toHaveText(RESULT2);
    await expect(card2.locator('.kvd-lab__versions')).toHaveText(VERSIONS2);
    await expect(card2.locator('.kvd-lab__updated')).toHaveText('updated 2026-11-17');
    await expect(card2.locator('.kvd-lab__updated time[datetime="2026-11-17"]')).toHaveCount(1);
    await expect(card2).toContainText('LAB 02');
  });

  test('search filters the list and a non-matching query shows "No labs match."', async ({ page }) => {
    await page.goto('/labs/');
    const search = page.getByLabel('Search labs');
    await expect(search).toBeVisible();
    const card = page.locator(`a.kvd-lab[href="${LAB}"]`);
    const card2 = page.locator(`a.kvd-lab[href="${LAB2}"]`);
    const card3 = page.locator(`a.kvd-lab[href="${LAB3}"]`);
    const empty = page.getByText('No labs match.');

    for (const q of ['codex', '0.167.2', 'AGENTS.md', 'Kvendra from']) {
      await search.fill(q);
      await expect(card, `query "${q}"`).toBeVisible();
      await expect(card2, `query "${q}"`).toBeHidden();
      await expect(card3, `query "${q}"`).toBeHidden();
      await expect(empty).toBeHidden();
    }

    for (const q of ['ollama', '0.24.0', 'Self-hosted', 'Docker and']) {
      await search.fill(q);
      await expect(card2, `query "${q}"`).toBeVisible();
      await expect(card, `query "${q}"`).toBeHidden();
      await expect(card3, `query "${q}"`).toBeHidden();
      await expect(empty).toBeHidden();
    }

    for (const q of ['counters', '0.71.4', 'Performance', '9,052']) {
      await search.fill(q);
      await expect(card3, `query "${q}"`).toBeVisible();
      await expect(card, `query "${q}"`).toBeHidden();
      await expect(card2, `query "${q}"`).toBeHidden();
      await expect(empty).toBeHidden();
    }

    await search.fill('zzz-no-such-lab');
    await expect(card).toBeHidden();
    await expect(card2).toBeHidden();
    await expect(card3).toBeHidden();
    await expect(empty).toBeVisible();

    await search.fill('');
    await expect(card).toBeVisible();
    await expect(card2).toBeVisible();
    await expect(card3).toBeVisible();
    await expect(empty).toBeHidden();
  });

  test('status chips filter and the aria-live count updates', async ({ page }) => {
    await page.goto('/labs/');
    const count = page.locator('[aria-live="polite"]');
    await expect(count).toHaveText('3 labs');
    const card = page.locator(`a.kvd-lab[href="${LAB}"]`);
    const card2 = page.locator(`a.kvd-lab[href="${LAB2}"]`);
    const card3 = page.locator(`a.kvd-lab[href="${LAB3}"]`);
    const chip = (name) => page.getByRole('button', { name, exact: true });

    await expect(chip('All')).toHaveAttribute('aria-pressed', 'true');

    await chip('Partial').click();
    await expect(chip('Partial')).toHaveAttribute('aria-pressed', 'true');
    await expect(chip('All')).toHaveAttribute('aria-pressed', 'false');
    await expect(card).toBeHidden();
    await expect(card2).toBeVisible();
    await expect(card3).toBeHidden();
    await expect(count).toHaveText('1 lab');
    await expect(page.getByText('No labs match.')).toBeHidden();

    await chip("Didn't work").click();
    await expect(count).toHaveText('0 labs');

    await chip('Works').click();
    await expect(card).toBeVisible();
    await expect(card3).toBeVisible();
    await expect(card2).toBeHidden();
    await expect(count).toHaveText('2 labs');

    // Keyboard: chips are buttons, reachable and operable from the keyboard.
    await chip('All').focus();
    await page.keyboard.press('Enter');
    await expect(chip('All')).toHaveAttribute('aria-pressed', 'true');
    await expect(count).toHaveText('3 labs');

    // Tool chips (from each lab's `tools`).
    await chip('Codex').click();
    await expect(chip('Codex')).toHaveAttribute('aria-pressed', 'true');
    await expect(card).toBeVisible();
    await expect(card2).toBeHidden();
    await expect(card3).toBeHidden();

    await chip('Codex').click();
    await chip('Ollama').click();
    await expect(chip('Ollama')).toHaveAttribute('aria-pressed', 'true');
    await expect(card2).toBeVisible();
    await expect(card).toBeHidden();
    await expect(card3).toBeHidden();

    // Lab 03's tools: each chip shows only Lab 03.
    await chip('Ollama').click();
    for (const tool of ['Hosted', 'Performance']) {
      await chip(tool).click();
      await expect(chip(tool)).toHaveAttribute('aria-pressed', 'true');
      await expect(card3, `tool "${tool}"`).toBeVisible();
      await expect(card, `tool "${tool}"`).toBeHidden();
      await expect(card2, `tool "${tool}"`).toBeHidden();
      await expect(count).toHaveText('1 lab');
      await chip(tool).click();
      await expect(chip(tool)).toHaveAttribute('aria-pressed', 'false');
    }
    await expect(count).toHaveText('3 labs');
  });
});

test.describe('/labs/ without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the cards are still visible and the controls are hidden', async ({ page }) => {
    await page.goto('/labs/');
    await expect(page.locator('a.kvd-lab')).toHaveCount(3);
    await expect(page.locator('a.kvd-lab').first()).toBeVisible();
    await expect(page.locator('a.kvd-lab').nth(1)).toBeVisible();
    await expect(page.locator('a.kvd-lab').nth(2)).toBeVisible();
    await expect(page.getByLabel('Search labs')).toBeHidden();
    await expect(page.getByText('No labs match.')).toBeHidden();
  });
});

test('/labs/codex-cli/ has the 8 section headings in order, the table and curly quotes', async ({
  page,
}) => {
  await page.goto(LAB);
  await expect(page.locator('h1')).toHaveText(TITLE);
  await expect(page.locator('.kvd-kicker')).toHaveText('Lab 01 · works');
  await expect(page.locator('.kvd-labpage__meta')).toHaveText(
    'Codex CLI 0.167.2 · hosted Kvendra MCP · 2026-11-12',
  );
  await expect(page.locator('.kvd-labpage__meta')).not.toContainText('updated');
  // Smart apostrophes are typographic; compare with straight ones.
  const h2 = (await page.locator('article h2').allTextContents()).map((t) =>
    t.trim().replace(/’/g, "'"),
  );
  expect(h2).toEqual([
    'Question',
    'Setup',
    'What we did',
    'Result: it works.',
    "What's different from Claude Code",
    'Limits and safety',
    'Reproduce it',
    'Links',
  ]);
  await expect(page.locator('article table')).toHaveCount(1);
  await expect(page.locator('article table tbody tr')).toHaveCount(6);

  const text = await page.locator('article').innerText();
  expect(text).toContain('“replaced by”');
  expect(text).toContain('“any MCP client”');
  expect(text).not.toContain('””');
  expect(text).not.toMatch(/"replaced by"|"any MCP client"/);

  await expect(page.locator('article a[href="/docs/codex/"]').first()).toBeVisible();
  await expect(page.locator('article a[href="https://kvendra.com/whats-new/"]')).toHaveCount(1);
  await expect(
    page.locator('article a[href="https://app.kvendra.cloud/hub/kvendra-platform/"]'),
  ).toHaveCount(1);
});

test('/labs/codex-cli/ TechArticle JSON-LD parses', async ({ page }) => {
  await page.goto(LAB);
  const blocks = await page.$$eval('script[type="application/ld+json"]', (ss) =>
    ss.map((s) => JSON.parse(s.textContent)),
  );
  const article = blocks.find((b) => b['@type'] === 'TechArticle');
  expect(article, 'no TechArticle JSON-LD').toBeTruthy();
  expect(article.headline).toBe(TITLE);
  expect(article.datePublished).toBe('2026-11-12');
  expect(article.dateModified).toBe('2026-11-12');
  expect(article.author).toMatchObject({ '@type': 'Organization', name: 'Kvendra' });
});

test('/labs/docker-ollama/ has its 10 headings in order, no table and the right links', async ({
  page,
}) => {
  await page.goto(LAB2);
  await expect(page.locator('h1')).toHaveText(TITLE2);
  await expect(page.locator('.kvd-kicker')).toHaveText('Lab 02 · partial');
  await expect(page.locator('.kvd-labpage__meta')).toHaveText(
    `${VERSIONS2} · 2026-05-21, updated 2026-11-17`,
  );
  await expect(page.locator('.kvd-labpage__meta time[datetime="2026-11-17"]')).toHaveCount(1);
  const h2 = (await page.locator('article h2').allTextContents()).map((t) =>
    t.trim().replace(/’/g, "'"),
  );
  expect(h2).toEqual([
    'Question',
    'Setup',
    'What we did',
    'Result: partial.',
    'What we learned',
    'Update — 2026-11-17: the two items we had not run',
    'Limits',
    'Next',
    'Reproduce it',
    'Links',
  ]);
  await expect(page.locator('article table')).toHaveCount(0);

  const text = await page.locator('article').innerText();
  for (const sub of ['What worked:', "What didn’t:", 'Not run yet:']) expect(text).toContain(sub);
  expect(text).not.toContain('This lab will be updated with those results.');
  expect(text).toContain('./scripts/smoke.sh');
  expect(text).toContain('kvendra-reference-stack');
  expect(text).toContain('“how do people log in?”');
  expect(text).toContain('“restore data after a disaster”');
  expect(text).toContain('“Installation with Docker Compose”');
  expect(text).toContain('“Embeddings providers”');
  expect(text).not.toMatch(/"Installation with Docker Compose"|"Embeddings providers"/);

  const hub = page.locator('article a[href="https://app.kvendra.cloud/hub/kvendra-platform/"]');
  await expect(hub).toHaveCount(3);
  await expect(hub.nth(0)).toHaveText('Installation with Docker Compose');
  await expect(hub.nth(1)).toHaveText('Embeddings providers');
  await expect(page.locator('article a[href="/labs/codex-cli/"]')).toHaveText('Lab 01 (Codex CLI)');
});

test('/labs/docker-ollama/ TechArticle JSON-LD parses', async ({ page }) => {
  await page.goto(LAB2);
  const blocks = await page.$$eval('script[type="application/ld+json"]', (ss) =>
    ss.map((s) => JSON.parse(s.textContent)),
  );
  const article = blocks.find((b) => b['@type'] === 'TechArticle');
  expect(article, 'no TechArticle JSON-LD').toBeTruthy();
  expect(article.headline).toBe(TITLE2);
  expect(article.datePublished).toBe('2026-05-21');
  expect(article.dateModified).toBe('2026-11-17');
  expect(article.description).toBe(RESULT2);
});

test('/labs/hosted-engine-counters/ has its headings in order and the two tables', async ({
  page,
}) => {
  await page.goto(LAB3);
  await expect(page.locator('h1')).toHaveText(TITLE3);
  await expect(page.locator('.kvd-kicker')).toHaveText('Lab 03 · works');
  await expect(page.locator('.kvd-labpage__meta')).toHaveText(`${VERSIONS3} · 2026-12-04`);
  await expect(page.locator('.kvd-labpage__meta')).not.toContainText('updated');
  const headings = await page.locator('article h2, article h3').evaluateAll((els) =>
    els.map((e) => `${e.tagName.toLowerCase()} ${e.textContent.trim()}`),
  );
  expect(headings).toEqual([
    'h2 Question',
    'h2 Setup',
    'h2 What we did',
    'h2 Result: it works.',
    'h3 Requests',
    'h3 Reads and writes',
    'h3 Bursts',
    'h3 Cold starts',
    'h2 Limits',
    'h2 Next',
  ]);
  await expect(page.locator('article ol > li')).toHaveCount(3);
  const tables = page.locator('article table');
  await expect(tables).toHaveCount(2);
  await expect(tables.nth(0).locator('thead th')).toHaveText(['', 'Hosted engine 0.71.4']);
  await expect(tables.nth(0).locator('tbody tr')).toHaveCount(5);
  await expect(tables.nth(1).locator('thead th')).toHaveText([
    'Operation',
    'Calls',
    'Median',
    '95th percentile',
  ]);
  await expect(tables.nth(1).locator('tbody tr')).toHaveCount(5);

  const text = await page.locator('article').innerText();
  expect(text).toContain('Agents called an operation 8,679 times: 8,526 reads (98.2%) and 153 writes (1.8%).');
  expect(text).toContain('31 of 1,035 invocations (3.0%) were cold starts');
});

test('/labs/hosted-engine-counters/ table cells do not wrap mid-number at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(LAB3, { waitUntil: 'networkidle' });
  const r = await page.evaluate(() => {
    const table = document.querySelectorAll('article table')[1];
    const cell = [...table.querySelectorAll('td')].find((td) => td.textContent.trim() === '6,115');
    const range = document.createRange();
    range.selectNodeContents(cell);
    return {
      found: !!cell,
      lines: range.getClientRects().length,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
  expect(r.found).toBe(true);
  // One client rect = the text renders on a single line. The table may scroll inside its box.
  expect(r.lines).toBe(1);
  expect(r.scrollWidth).toBe(375);
});

test('/labs/hosted-engine-counters/ TechArticle JSON-LD parses', async ({ page }) => {
  await page.goto(LAB3);
  const blocks = await page.$$eval('script[type="application/ld+json"]', (ss) =>
    ss.map((s) => JSON.parse(s.textContent)),
  );
  const article = blocks.find((b) => b['@type'] === 'TechArticle');
  expect(article, 'no TechArticle JSON-LD').toBeTruthy();
  expect(article.headline).toBe(TITLE3);
  expect(article.datePublished).toBe('2026-12-04');
  expect(article.dateModified).toBe('2026-12-04');
  expect(article.description).toBe(RESULT3);
});

test('/labs/ and the lab have SEO metadata and are in the sitemap', async ({ page, request }) => {
  for (const route of ['/labs/', LAB, LAB2, LAB3]) {
    await page.goto(route);
    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(new URL(og).pathname).toMatch(/^\/brand\//);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(new URL(canonical).pathname).toBe(route);
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://kvendra.dev/labs/</loc>');
  expect(sitemap).toContain(`<loc>https://kvendra.dev${LAB}</loc>`);
  expect(sitemap).toContain(`<loc>https://kvendra.dev${LAB2}</loc>`);
  expect(sitemap).toContain(`<loc>https://kvendra.dev${LAB3}</loc>`);
});

for (const width of [375, 1440]) {
  test(`nav has "Labs" right after "Docs" at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const items = await page.$$eval('nav.kvd-nav > a, nav.kvd-nav > details > summary', (els) =>
      els.map((e) => e.textContent.replace('▾', '').trim()),
    );
    const docs = items.indexOf('Docs');
    expect(docs).toBeGreaterThanOrEqual(0);
    expect(items[docs + 1]).toBe('Labs');
    const labs = page.locator('nav.kvd-nav > a[href="/labs/"]');
    await expect(labs).toBeVisible();
  });
}

for (const route of ['/labs/', LAB, LAB2, LAB3]) {
  test(`${route} raises 0 CSP violations under a strict script policy`, async ({ page, request }) => {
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
    await page.goto(route, { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
    if (route === '/labs/') {
      // The self-hosted filter script ran under that policy: the controls are revealed.
      await expect(page.getByLabel('Search labs')).toBeVisible();
    }
  });

  test(`${route} has no horizontal overflow at 375px`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(route, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

// Nav current page (ISSUE-KVD-DEV-6A0484): "Labs" is current on /labs/ and /labs/<slug>/,
// "Docs" on docs pages, never both. The nav wraps at 375 px (there is no separate mobile menu),
// so the same links are checked at the mobile and the desktop width.
for (const width of [375, 1440]) {
  for (const route of ['/labs/', LAB]) {
    test(`nav marks "Labs", not "Docs", as current on ${route} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      await expect(page.locator('nav.kvd-nav > a[href="/labs/"]')).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('nav.kvd-nav > a[href="/docs/"]')).not.toHaveAttribute('aria-current', /.*/);
    });
  }

  test(`nav marks "Docs", not "Labs", as current on /docs/ at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/docs/');
    await expect(page.locator('nav.kvd-nav > a[href="/docs/"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('nav.kvd-nav > a[href="/labs/"]')).not.toHaveAttribute('aria-current', /.*/);
  });
}
