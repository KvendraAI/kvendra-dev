// kvendra.dev/llms.txt (ISSUE-KVD-6E8190): the template follows the switch in src/data/agents.mjs
// (see src/data/llms.mjs). The template stays under src/pages (the `_` prefix keeps it out of the
// routes) so the content linter still scans it.
import type { APIRoute } from 'astro';

import { ANTIGRAVITY_GUIDE } from '../data/agents.mjs';
import { renderLlms } from '../data/llms.mjs';
import template from './_llms/llms.template.txt?raw';

export const GET: APIRoute = () =>
  new Response(renderLlms(template, ANTIGRAVITY_GUIDE), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
