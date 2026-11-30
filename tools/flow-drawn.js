const { open } = require('./harness');
const [,, W = '820', H = '1180', tag = 't'] = process.argv;
(async () => {
  const t = await open({ width: +W, height: +H, mockOpts: { tick: 70, chunk: 22, doodleDelay: 2500, think: 3000 } });
  const p = t.page;
  await p.waitForTimeout(5500); await t.shot(tag + '-home');
  await p.click('#cta-write'); await p.waitForTimeout(1600);
  await p.click('#tab-draw'); await p.waitForTimeout(400);
  const box = await p.locator('#sketch').boundingBox();
  const draw = async (pts) => { await p.mouse.move(box.x + pts[0][0] * box.width, box.y + pts[0][1] * box.height); await p.mouse.down(); for (const q of pts) await p.mouse.move(box.x + q[0] * box.width, box.y + q[1] * box.height, { steps: 5 }); await p.mouse.up(); };
  await draw([[0.2, 0.2], [0.3, 0.35], [0.4, 0.2], [0.5, 0.35], [0.6, 0.2]]);
  await p.click('.crayon[data-color="#1d8a63"]'); await p.click('[data-kind="crayon"]');
  await draw([[0.5, 0.45], [0.3, 0.75], [0.7, 0.75], [0.5, 0.45]]);
  await p.click('.stampbtn[data-stamp="star"]'); await p.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.42);
  await p.waitForTimeout(400); await t.shot(tag + '-draw');
  await p.fill('#kid-name', 'Mia');
  await p.click('#btn-send');
  await p.waitForTimeout(900); await t.shot(tag + '-send-1');
  await p.waitForTimeout(1300); await t.shot(tag + '-send-2');
  await p.waitForSelector('#v-reply:not([hidden])', { timeout: 40000 });
  const t0 = Date.now();
  await p.waitForTimeout(6000); await t.shot(tag + '-reply-1');
  await p.waitForSelector('#after:not([hidden])', { timeout: 180000 });
  console.log('writing took', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await p.waitForTimeout(1200); await t.shot(tag + '-reply-done', { fullPage: true });
  const calls = await p.evaluate(() => window.__calls.map((c) => [c.tier, c.images, c.input.length]));
  console.log('calls', calls);
  if (!calls.length) throw new Error('mock sample was not used');
  // nice list
  await p.click('#btn-list'); await p.waitForTimeout(2500); await t.shot(tag + '-list-1');
  await p.waitForSelector('#cert-wrap:not([hidden])', { timeout: 20000 }); await p.waitForTimeout(800); await t.shot(tag + '-list-2', { fullPage: true });
  // mailbox
  await p.click('#btn-mailbox'); await p.waitForTimeout(900); await t.shot(tag + '-mailbox');
  // grown-ups
  await p.click('#btn-home'); await p.waitForTimeout(600); await p.click('#btn-grown'); await p.waitForTimeout(500);
  const q = await p.textContent('#gate-q');
  const m = /(\d+)\s+(times|plus|minus)\s+(\d+)/.exec(q);
  const ans = m[2] === 'times' ? m[1] * m[3] : m[2] === 'plus' ? +m[1] + +m[3] : m[1] - m[3];
  await p.fill('#gate-answer', String(ans)); await p.click('#gate-form button'); await p.waitForTimeout(600);
  await t.shot(tag + '-grown', { fullPage: true });
  console.log('scrollW', await p.evaluate(() => document.documentElement.scrollWidth), 'errors', t.errors);
  await t.browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
