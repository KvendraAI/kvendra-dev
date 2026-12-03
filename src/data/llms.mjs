// kvendra.dev/llms.txt variants (ISSUE-KVD-6E8190). The text lives in
// src/pages/_llms/llms.template.txt; src/pages/llms.txt.ts renders it with the switch below.
//   'A'  — the template as written, without the antigravity:start/end markers.
//   'B2' — the Antigravity block is dropped and the agent lists take the KGTM substitution rule
//          (DOC-KGTM-F461A8): «Claude Code, Codex CLI or Antigravity» → «Claude Code or Codex CLI»,
//          «Codex CLI and Antigravity» → «Codex CLI». Rendering fails if "Antigravity" is left.
const BLOCK = /<!-- antigravity:start -->\n([\s\S]*?)<!-- antigravity:end -->\n/;

/** @param {string} src @param {boolean} antigravity */
export function renderLlms(src, antigravity) {
  if (!BLOCK.test(src)) throw new Error('llms template: antigravity block markers not found');
  if (antigravity) return src.replace(BLOCK, '$1');
  const out = src
    .replace(BLOCK, '')
    .replaceAll('Claude Code, Codex CLI or Antigravity', 'Claude Code or Codex CLI')
    .replaceAll('Codex CLI and Antigravity', 'Codex CLI');
  if (/antigravity/i.test(out)) throw new Error('llms.txt variant B still names Antigravity');
  return out;
}
