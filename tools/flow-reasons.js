// Client behavior when Santa's helper misbehaves: reasons, quiet retries, timeouts. Mocks the santa function with route handlers.
const { open } = require('./harness');
const GOOD = '@@READ\nname: Mia\nage: 6\nwishes: a bike\nsaw: A letter about a bike!\ntranscript: Dear Santa\n@@DRAW\na red bike\n@@LETTER\nDear Mia,\n\nA bike is a fine wish, and the elves wrote it down in the big green book.\n\nWith love and jingle bells,\n@@PS\nBlitzen says hi.\n@@MISSIONS\nShare a toy\nHelp at home\nHug someone\n@@TITLE\nChief Bike Fan\n@@NOTE\nMia wants a bike.';
const sse = (text) => ({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: `data: ${JSON.stringify({ delta: text })}\n\ndata: ${JSON.stringify({ done: true, truncated: false })}\n\n` });
const json = (status, obj) => ({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(obj) });
const DOODLE = 'M10 10 L90 10 L90 90 L10 90 Z\nM20 20 L80 80\nM80 20 L20 80';
let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!ok) failed++; };

async function scenario(name, handler, expect, { clock = false } = {}) {
  const t = await open({ noMock: true });
  const { page } = t;
  let letterCalls = 0;
  await page.route('**/functions/v1/santa', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    const body = JSON.parse(route.request().postData() || '{}');
    if (body.kind === 'doodle') return route.fulfill(sse(DOODLE));
    letterCalls++;
    return handler(route, letterCalls);
  });
  await page.waitForTimeout(800);
  const run = () => page.evaluate(async () => {
    const letter = { id: 'x' + Math.random(), ts: Date.now(), from: 'Mia', mode: 'type', voice: 'santa', text: 'Dear Santa, I want a red bike please.', seed: 1 };
    const r = await Santa.write(letter, {});
    return { standby: r.standby, why: r.standbyWhy || '', letter: (r.letter || '').slice(0, 20) };
  });
  let res;
  if (clock) {
    await page.evaluate(() => { window.__done = null; const letter = { id: 'x', ts: Date.now(), from: 'Mia', mode: 'type', voice: 'santa', text: 'Dear Santa, I want a red bike please.', seed: 1 }; Santa.write(letter, {}).then((r) => { window.__done = { standby: r.standby, why: r.standbyWhy || '' }; }); });
    await page.waitForTimeout(500);
    // The 45 s start timer is real, so this one case takes about 45 s.
    await page.waitForFunction(() => window.__done, null, { timeout: 70000 });
    res = await page.evaluate(() => window.__done);
  } else res = await run();
  const ok = expect(res, letterCalls);
  check(name, ok, JSON.stringify(res) + ' letterCalls=' + letterCalls);
  await t.browser.close();
}

(async () => {
  await scenario('overloaded once, then fine: no standby (quiet retry)', (r, n) => n === 1 ? r.fulfill(json(502, { code: 'error', why: 'overloaded' })) : r.fulfill(sse(GOOD)), (x, n) => !x.standby && n === 2);
  await scenario('overloaded twice: standby with reason overloaded', (r) => r.fulfill(json(502, { code: 'error', why: 'overloaded' })), (x, n) => x.standby === 'error' && x.why === 'overloaded' && n === 2);
  await scenario('monthly cap: standby budget, no retry', (r) => r.fulfill(json(429, { code: 'rate_limited', why: 'budget' })), (x, n) => x.standby === 'rate_limited' && x.why === 'budget' && n === 1);
  await scenario('family limit: no retry', (r) => r.fulfill(json(429, { code: 'rate_limited', why: 'limit' })), (x, n) => x.standby === 'rate_limited' && x.why === 'limit' && n === 1);
  await scenario('safety decline: refused, no retry', (r) => r.fulfill(json(400, { code: 'refused', why: 'safety' })), (x, n) => x.standby === 'refused' && x.why === 'safety' && n === 1);
  await scenario('reply cut short once, then fine: no standby', (r, n) => n === 1 ? r.fulfill(sse('@@READ\nname: Mia\nage: 6\n')) : r.fulfill(sse(GOOD)), (x, n) => !x.standby && n === 2);
  await scenario('reply cut short twice: standby format', (r) => r.fulfill(sse('@@READ\nname: Mia\nage: 6\n')), (x, n) => x.standby === 'format' && x.why === 'format' && n === 2);
  await scenario('model said REFUSED: refused, no retry', (r) => r.fulfill(sse('REFUSED')), (x, n) => x.standby === 'refused' && x.why === 'safety' && n === 1);
  await scenario('stream error event overloaded in body: retried', (r, n) => n === 1 ? r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body: 'data: {"error":true,"code":"error","why":"overloaded"}\n\n' }) : r.fulfill(sse(GOOD)), (x, n) => !x.standby && n === 2);
  await scenario('connection refused: standby network', (r) => r.abort('failed'), (x, n) => x.standby === 'error' && /^(network|offline)$/.test(x.why) && n === 2);
  await scenario('no answer for 45 s: client timeout (waits in real time)', () => new Promise(() => {}), (x, n) => x.standby === 'error' && x.why === 'client_timeout' && n === 1, { clock: true });
  console.log(failed ? failed + ' FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
