const { open } = require('./harness');
(async () => {
  for (const [w, h, tag, reduced] of [[390, 844, 'lens-p', true], [820, 1180, 'lens-t', false]]) {
    const t = await open({ width: w, height: h, reduced, mockOpts: { tick: 30, chunk: 60, doodleDelay: 600, think: 200 } });
    const p = t.page;
    await p.waitForTimeout(800); await p.click('#cta-write'); await p.waitForTimeout(500);
    await p.fill('#letter-text', 'Dear Santa,\n\nI would like a red bicycle and a puppy.'); await p.fill('#kid-name', 'Mia'); await p.click('#btn-send');
    await p.waitForSelector('#v-reply:not([hidden])', { timeout: 60000 });
    const t0 = Date.now();
    await p.waitForTimeout(4200); await t.shot(tag + '-1');
    await p.waitForTimeout(9000); await t.shot(tag + '-2');
    if (tag === 'lens-t') { await p.click('#btn-lens'); await p.waitForTimeout(600); await t.shot(tag + '-3'); await p.click('#btn-lens'); }
    await p.waitForSelector('#after:not([hidden])', { timeout: 240000 });
    const calls = await p.evaluate(() => (window.__calls || []).length);
    if (!calls) throw new Error('mock sample was not used');
    console.log(tag, 'writing took', ((Date.now() - t0) / 1000).toFixed(1), 's', 'errors', t.errors, 'scrollW', await p.evaluate(() => document.documentElement.scrollWidth));
    await p.waitForTimeout(800); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await t.shot(tag + '-done');
    await t.browser.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
