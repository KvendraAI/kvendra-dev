import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

import { ANTIGRAVITY_GUIDE } from '../data/agents.mjs';

// Static sitemap, generated at build time from the .astro pages (no extra
// dependency). Every page lives at a trailing-slash directory URL because the
// build uses format:'directory'. Dynamic routes are added from their content
// collections (labs: /labs/<slug>/); the Antigravity guide is a dynamic route built only when
// ANTIGRAVITY_GUIDE (src/data/agents.mjs).
const pages = import.meta.glob('./**/*.astro', { eager: false });

function toPath(file: string): string {
  const route = file
    .replace(/^\.\//, '')
    .replace(/\.astro$/, '')
    .replace(/(^|\/)index$/, '');
  return route ? `/${route}/` : '/';
}

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://kvendra.dev');
  const labs = (await getCollection('labs')).map((l) => `/labs/${l.slug}/`);
  const paths = Object.keys(pages)
    .filter((f) => !/\[|\/_|^\.\/_|404\.astro$/.test(f))
    .map(toPath)
    .concat(labs)
    .concat(ANTIGRAVITY_GUIDE ? ['/docs/antigravity/'] : [])
    .sort();
  const urls = paths
    .map((p) => `  <url><loc>${new URL(p, base).href}</loc></url>`)
    .join('\n');
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `${urls}\n` +
    '</urlset>\n';
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
