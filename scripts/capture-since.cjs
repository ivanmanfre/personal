// Captures of the second page (/scan/<slug>/since) from local asset files.
//   ROWS_DIR=<folder of *.json assets> BASE=http://localhost:4733 OUT=/path/to/shots node scripts/capture-since.cjs
// ROWS_DIR may be OUTSIDE the repo (real data stays out of the public repo). BASE is a local `vite preview` of a
// VITE_BASE=/scan/ build. The page's RPC (rest/v1/rpc/ivan_second_resource_public) is fulfilled with the file's JSON;
// scan-open, edge functions and every other non-GET request are aborted, service workers are blocked, storage
// video/GIF is blocked (blockStorageMedia). Fails (exit 1) on horizontal overflow or the not-found state.
const path = require('path'), os = require('os'), fs = require('fs');
const req = (m) => { try { return require(m); } catch { return require(path.join(os.homedir(), '.claude/skills/playwright-driver/node_modules', m)); } };
const pw = req('playwright');
const blockStorageMedia = require(path.join(os.homedir(), '.claude/skills/playwright-driver/block-storage-media.js'));
const BASE = process.env.BASE || 'http://localhost:4733', OUT = process.env.OUT || path.join(os.tmpdir(), 'since-shots');
const DIR = process.env.ROWS_DIR;
if (!DIR || !fs.existsSync(DIR)) { console.error('ROWS_DIR must be a folder of *.json asset files'); process.exit(2); }
const rows = fs.readdirSync(DIR).filter(f => /\.json$/.test(f) && f !== 'raw.json').map(f => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))).filter(a => a && a.slug);
if (!rows.length) { console.error('no asset files with a slug in ' + DIR); process.exit(2); }
const bySlug = new Map(rows.map(a => [a.slug, a]));
const WIDTHS = [[390, 844], [1440, 900]];
fs.mkdirSync(OUT, {recursive: true});
const CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'};

async function guard(ctx, hits) {
  // Registered first so it runs last: Playwright tries the newest route first, and this one ends in route.fallback().
  await blockStorageMedia(ctx);
  await ctx.route('**/*', route => {
    const r = route.request(), u = r.url(), m = r.method(), local = /^http:\/\/(localhost|127\.0\.0\.1)/.test(u);
    if (!local && /rest\/v1\/rpc\/ivan_second_resource_public/.test(u)) {
      if (m === 'OPTIONS') return route.fulfill({status: 204, headers: CORS});
      let slug = ''; try { slug = JSON.parse(r.postData() || '{}').p_slug || ''; } catch {}
      hits.push(slug);
      const a = bySlug.get(slug);
      return route.fulfill({status: 200, contentType: 'application/json', headers: CORS, body: JSON.stringify(a || null)});
    }
    if (!local && (/\/functions\/v1\/|scan-open|page-open|pageview|googletagmanager|google-analytics/i.test(u) || !['GET', 'HEAD', 'OPTIONS'].includes(m))) return route.abort('blockedbyclient');
    return route.fallback();
  });
}
async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
}
/** On-scroll reveals only run in view: walk the page once so the full-page shot shows the settled state. */
async function scrollThrough(page) {
  for (let i = 0; i < 80; i++) { const done = await page.evaluate(() => { window.scrollBy(0, window.innerHeight * .7); return window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2; }); await page.waitForTimeout(120); if (done) break; }
  await page.waitForTimeout(700);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
}

(async () => {
  const b = await pw.chromium.launch();
  const failures = [];
  for (const [slug, a] of bySlug) for (const [w, h] of WIDTHS) {
    const ctx = await b.newContext({viewport: {width: w, height: h}, serviceWorkers: 'block', deviceScaleFactor: 1});
    const hits = [];
    await guard(ctx, hits);
    const page = await ctx.newPage();
    const opens = []; page.on('request', r => { if (/scan-open/.test(r.url())) opens.push(r.url()); });
    await page.goto(`${BASE}/scan/${slug}/since/`, {waitUntil: 'networkidle'});
    await settle(page);
    const notFound = await page.evaluate(() => /Report not available/.test(document.body.innerText));
    if (!notFound) await scrollThrough(page);
    await page.screenshot({path: `${OUT}/${slug}-${w}.png`, fullPage: true});
    const m = await page.evaluate(() => ({text: document.body.innerText, over: document.documentElement.scrollWidth > document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth}));
    if (w === WIDTHS[0][0]) fs.writeFileSync(`${OUT}/${slug}.txt`, m.text);
    const bad = [];
    if (notFound) bad.push('shows the not-found state');
    if (m.over) bad.push(`horizontal overflow (scrollWidth ${m.sw} > clientWidth ${m.cw})`);
    if (!hits.length) bad.push('the RPC was never called');
    if (opens.length) bad.push('a scan-open request was attempted: ' + opens.length);
    console.log(slug, w, bad.length ? 'FAIL ' + bad.join('; ') : 'ok', JSON.stringify({status: a.status, h1: await page.evaluate(() => document.querySelector('h1')?.textContent || '')}));
    for (const x of bad) failures.push(`${slug} ${w}: ${x}`);
    await ctx.close();
  }
  await b.close();
  if (failures.length) { console.error('\nFAILED:\n' + failures.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
