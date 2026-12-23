import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

// The site's own address, for the picture and text people see when they paste a link to it. On Vercel this can stay empty, because
// a build there knows its address. Fill it in for a domain of your own or another host, like 'https://storm.example.com'.
const SITE = '';
const PICTURE = 'The words Storm by hand in cut paper letters, leaning in the wind above a paper ship on torn green waves.';

const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env, site = (SITE_URL || SITE || (vercel ? `https://${vercel}` : '')).replace(/\/+$/, '');
// The drawings keep their names, so each build adds a short stamp of what is in them. Browsers can then keep them for a year (see
// vercel.json) and still fetch new ones the moment a drawing changes.
const files = readdirSync('public/art', { recursive: true }).filter((f) => f.endsWith('.webp')).sort(), mark = createHash('sha256'); for (const f of files) mark.update(f.replaceAll('\\', '/')).update(readFileSync(`public/art/${f}`));
const stamp = `?v=${mark.digest('hex').slice(0, 8)}`, dated = (text) => text.replace(/\/art\/[\w/-]+\.webp/g, `$&${stamp}`);
const storm = {
  name: 'storm', enforce: 'pre',
  transform(code, id) { return /\.css$/.test(id) ? { code: dated(code), map: null } : null; },
  transformIndexHtml(html) {
    const meta = (property, content) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' });
    const tags = [meta('og:image', `${site}/share.jpg`), meta('og:image:width', '1200'), meta('og:image:height', '630'), meta('og:image:alt', PICTURE)];
    if (site) tags.push(meta('og:url', `${site}/`), { tag: 'link', attrs: { rel: 'canonical', href: `${site}/` }, injectTo: 'head' });
    return { html: dated(html), tags };
  },
  closeBundle() { if (!site) console.log('\nNo site address yet, so shared links may come without their picture. Set SITE in vite.config.js.'); },
};
export default defineConfig(({ command }) => ({
  define: { __ART__: JSON.stringify(stamp) }, plugins: [{ ...storm, closeBundle: command === 'build' ? storm.closeBundle : undefined }],
  build: { target: 'es2022', assetsInlineLimit: 0 }, server: { host: '127.0.0.1' }, preview: { host: '127.0.0.1' },
}));
