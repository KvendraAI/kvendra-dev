// Shared check for the agent guides (ISSUE-KVD-3259EB): every code block on the page keeps each of
// its lines on one rendered line (no URL or token broken mid-word), scrolls sideways inside its own
// box, and the page itself does not overflow. Used at 375 px. Exception: a block marked
// data-break-long-lines (the Antigravity MCP config JSON) keeps its lines but breaks a long one
// anywhere (white-space: pre-wrap; overflow-wrap: anywhere), so it never scrolls; and a block marked
// data-prompt (a prompt to paste, prose) wraps at spaces and never scrolls.
import { expect } from '@playwright/test';

export async function expectCodeBlocksKeepLinesWhole(page) {
  const blocks = await page.locator('article pre').evaluateAll((pres) =>
    pres.map((pre) => {
      const code = pre.querySelector('code') || pre;
      const style = getComputedStyle(code);
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      const wrapped = [];
      let lines = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent;
        let start = 0;
        for (const line of text.split('\n')) {
          const end = start + line.length;
          if (line.trim()) {
            lines += 1;
            const range = document.createRange();
            range.setStart(node, start);
            range.setEnd(node, end);
            const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
            if (tops.size !== 1) wrapped.push(line);
          }
          start = end + 1;
        }
      }
      return {
        breaks: pre.hasAttribute('data-break-long-lines'),
        prompt: pre.hasAttribute('data-prompt'),
        lines,
        wrapped,
        whiteSpace: style.whiteSpace,
        overflowWrap: style.overflowWrap,
        overflowX: getComputedStyle(pre).overflowX,
        scrolls: pre.scrollWidth > pre.clientWidth,
      };
    }),
  );
  expect(blocks.length).toBeGreaterThan(0);
  for (const b of blocks) {
    expect(b.lines).toBeGreaterThan(0);
    if (b.breaks) {
      expect([b.whiteSpace, b.overflowWrap, b.scrolls]).toEqual(['pre-wrap', 'anywhere', false]);
      continue;
    }
    if (b.prompt) {
      expect([b.whiteSpace, b.scrolls]).toEqual(['pre-wrap', false]);
      continue;
    }
    expect(b.wrapped, `lines broken across rows: ${b.wrapped.join(' | ')}`).toEqual([]);
    expect(b.whiteSpace).toBe('pre');
    expect(b.overflowX).toBe('auto');
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
}
