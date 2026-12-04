// Audit agent's automated checks. Usage, from the repository root:
//   node ux-agents/audit/run-audit.mjs <page.html> [more pages] [--out <file.json>]
// Pages are paths relative to the repository root. The repository is served
// over HTTP so relative paths such as ../../../css/buckholt.css resolve.

import { createServer } from 'node:http';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');

let chromium, AxeBuilder;
try {
  ({ chromium } = await import('playwright'));
  ({ default: AxeBuilder } = await import('@axe-core/playwright'));
} catch {
  console.error(
    'The checker is not set up yet. From the repository root run:\n' +
    '  npm install --prefix ux-agents/audit\n' +
    '  npx --prefix ux-agents/audit playwright install chromium'
  );
  process.exit(2);
}

const args = process.argv.slice(2);
const outIndex = args.indexOf('--out');
const outFile = outIndex >= 0 ? args[outIndex + 1] : null;
const pages = args.filter((a, i) => a !== '--out' && i !== outIndex + 1);
if (pages.length === 0) {
  console.error('Name at least one page, for example ux-agents/prototypes/brokerhub-signin/index.html');
  process.exit(2);
}
for (const p of pages) {
  if (!existsSync(path.join(repoRoot, p))) {
    console.error(`Page not found: ${p}`);
    process.exit(2);
  }
}

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(repoRoot, urlPath);
  if (!file.startsWith(repoRoot)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const results = { date: new Date().toISOString(), pages: [] };

for (const page of pages) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const tab = await context.newPage();
  const failedRequests = [];
  tab.on('requestfailed', r => failedRequests.push(r.url()));
  await tab.goto(`${base}/${page.split(path.sep).join('/')}`, { waitUntil: 'load', timeout: 30000 }).catch(e => failedRequests.push(String(e)));

  const axe = await new AxeBuilder({ page: tab }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const axeIssues = axe.violations.map(v => ({
    impact: v.impact, rule: v.id, help: v.help, nodes: v.nodes.map(n => n.target.join(' ')).slice(0, 10)
  }));

  // Keyboard walk: Tab until focus returns to an element already seen, or 80 steps.
  const focusPath = [];
  const seen = new Set();
  for (let i = 0; i < 80; i++) {
    await tab.keyboard.press('Tab');
    const info = await tab.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const visible = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none';
      const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '').trim().slice(0, 60);
      const id = el.id ? `#${el.id}` : '';
      return { key: el.tagName.toLowerCase() + id + '|' + name, element: el.tagName.toLowerCase() + id, name, visibleFocus: visible };
    });
    if (!info) continue;
    if (seen.has(info.key)) break;
    seen.add(info.key);
    focusPath.push({ element: info.element, name: info.name, visibleFocus: info.visibleFocus });
  }

  // Hard-coded values in the prototype's own CSS and inline styles (Buckholt CSS is not scanned).
  const folder = path.dirname(path.join(repoRoot, page));
  const hardCoded = [];
  const valuePattern = /(#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|\b\d+(\.\d+)?px\b|font-family\s*:[^;]+)/gi;
  const ownCss = (await readdir(folder)).filter(f => f.endsWith('.css'));
  for (const f of ownCss) {
    const lines = (await readFile(path.join(folder, f), 'utf8')).split('\n');
    lines.forEach((line, i) => {
      const code = line.replace(/var\([^)]*\)/g, '');
      const found = code.match(valuePattern);
      if (found) hardCoded.push({ where: `${f}:${i + 1}`, values: found });
    });
  }
  const html = await readFile(path.join(repoRoot, page), 'utf8');
  for (const m of html.matchAll(/style="([^"]*)"/g)) {
    const found = m[1].replace(/var\([^)]*\)/g, '').match(valuePattern);
    if (found) hardCoded.push({ where: `${path.basename(page)} inline style`, values: found });
  }
  const xClasses = [...new Set([...html.matchAll(/class="[^"]*\b(x-[\w-]+)/g)].map(m => m[1]))];

  results.pages.push({ page, axeIssues, focusPath, hardCoded, xClasses, failedRequests });
  await context.close();
}

await browser.close();
server.close();

const out = outFile || path.join(path.dirname(pages[0]), 'audit-raw.json');
await writeFile(path.resolve(repoRoot, out), JSON.stringify(results, null, 2));

for (const p of results.pages) {
  const count = imp => p.axeIssues.filter(i => i.impact === imp).length;
  console.log(`\n${p.page}`);
  console.log(`  axe: ${count('critical')} critical, ${count('serious')} serious, ${count('moderate') + count('minor')} other`);
  console.log(`  keyboard: ${p.focusPath.length} stops, ${p.focusPath.filter(f => !f.visibleFocus).length} with no visible focus`);
  console.log(`  hard-coded values: ${p.hardCoded.length} places · x- classes: ${p.xClasses.join(', ') || 'none'}`);
  if (p.failedRequests.length) console.log(`  could not load: ${p.failedRequests.length} files (fonts or CDN?), see the JSON`);
}
console.log(`\nRaw results: ${out}`);
