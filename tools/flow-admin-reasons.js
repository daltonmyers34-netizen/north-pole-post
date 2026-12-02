// Admin Workshop health breakdown: standby reasons and safety kinds, with a mocked npp-admin. Shots go to the folder in argv[2].
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs = require('fs'), path = require('path');
const out = process.argv[2] || path.join(__dirname, '..', 'shots');
fs.mkdirSync(out, { recursive: true });
const now = Date.now(), H = 3600e3;
const ev = [];
let id = 0;
const add = (ago, name, props = {}, sid) => ev.push([now - ago * H, name, sid || 's' + (++id).toString().padStart(8, 'a'), null, props]);
for (let i = 0; i < 30; i++) { add(2 + i * 4, 'page_view'); add(2 + i * 4, 'letter_sent', { mode: 'type' }); add(2 + i * 4, 'reply_shown', { mode: 'type', st: 'ok' }); }
[['format', 'format'], ['format', 'format'], ['format', ''], ['error', 'overloaded'], ['error', 'overloaded'], ['error', 'client_timeout'], ['error', 'timeout'], ['rate_limited', 'limit'], ['rate_limited', 'budget'], ['error', 'network'], ['offline', 'offline'], ['refused', 'safety'], ['not_granted', ''], ['rate_limited', '']].forEach((x, i) => add(3 + i * 5, 'reply_shown', Object.assign({ mode: 'type', st: x[0] }, x[1] ? { why: x[1] } : {})));
const today = new Date(now).toISOString().slice(0, 10);
const daily = (metric, n) => ({ day: today, metric, n, usd: 0 });
const respond = (variant) => ({
  ok: true, cap_usd: 50, daily_cap: 800,
  data: {
    generated_at: now, events: ev.sort((a, b) => a[0] - b[0]), event_count: ev.length, truncated: false,
    daily: variant === 'mixed'
      ? [daily('req_letter', 60), daily('req_doodle', 55), daily('mod_block', 7), daily('mod_adult', 3), daily('mod_harm', 1), daily('mod_rules', 1), daily('retry_saved', 4), daily('upstream_error', 2)]
      : [daily('req_letter', 60), daily('mod_block', 1)],
    daily_all: {}, totals_all: {}, sessions_all: 30, first_event: now - 80 * H, spend: [], month: today.slice(0, 7), global_today: 12,
  },
});
(async () => {
  for (const variant of ['mixed', 'legacy']) {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
    const ctx = await browser.newContext({ viewport: { width: 430, height: 1200 }, deviceScaleFactor: 2 });
    await ctx.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await ctx.route('https://fonts.gstatic.com/**', (r) => r.abort());
    await ctx.route('**/functions/v1/npp-admin', (r) => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(respond(variant)) }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('npp:admin', JSON.stringify({ token: 'x', exp: Date.now() + 1e10 })));
    await page.goto('file://' + path.join(__dirname, '..', 'dist', 'admin', 'index.html'));
    await page.waitForSelector('#lights .light', { timeout: 15000 });
    await page.waitForTimeout(1200);
    const text = await page.$$eval('#lights .light', (rows) => rows.slice(0, 4).map((r) => r.innerText.replace(/\n+/g, ' | ')));
    console.log(variant, text.filter((t) => /Real replies|Safety check/.test(t)));
    await (await page.$('#lights')).scrollIntoViewIfNeeded();
    await (await page.$('#lights')).screenshot({ path: path.join(out, `admin-health-${variant}.png`) });
    console.log(variant, 'page errors', errors);
    await browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
