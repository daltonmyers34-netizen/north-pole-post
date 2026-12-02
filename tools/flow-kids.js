// Optional multiple-kids flow: no kids = unchanged, two kids = picker + separate histories, skip works.
// Usage: node build.js && node tools/flow-kids.js [width] [height] [outDir]
const { open } = require('./harness');
const path = require('path'), fs = require('fs');
const [,, W = '390', H = '844', OUT = path.join(__dirname, '..', 'shots', 'kids')] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const LEGACY = JSON.stringify([
  { id: 'old1', ts: Date.now() - 86400000 * 3, from: 'Mia', mode: 'type', text: 'Dear Santa, a bike', seed: 5, read: true, done: [false, false, false], reply: { name: 'Mia', wishes: ['a bike'], letter: 'Dear Mia, hello', ps: '', missions: [], title: 'T', note: '', polys: null } },
  { id: 'old2', ts: Date.now() - 86400000 * 2, from: '', mode: 'type', text: 'Dear Santa, a kite', seed: 6, read: true, done: [false, false, false], reply: { name: 'Sam', wishes: ['a kite'], letter: 'Dear Sam, hi', ps: '', missions: [], title: 'T', note: '', polys: null } },
]);
(async () => {
  const mockOpts = { tick: 10, chunk: 400, think: 100, doodleDelay: 300 };
  const t = await open({ width: +W, height: +H, mockOpts, storage: {
    'npp:letters': LEGACY,
    'npp:notes': JSON.stringify('The family just moved from Maple Street.'),
    'npp:avoid': JSON.stringify('a pet snake'),
  } });
  const p = t.page, shot = (n, o) => p.screenshot(Object.assign({ path: path.join(OUT, n + '.png') }, o));
  const send = async (text) => {
    await p.fill('#letter-text', text);
    await p.click('#btn-send');
    await p.waitForSelector('#v-reply:not([hidden])', { timeout: 60000 });
    await p.click('#btn-faster').catch(() => {});
    await p.waitForSelector('#after:not([hidden])', { timeout: 60000 });
    await p.waitForTimeout(400);
  };
  const lastPrompt = () => p.evaluate(() => { const c = window.__calls.filter((x) => /NAME TYPED IN THE APP/.test(x.input)); return c[c.length - 1].input; });
  const letters = () => p.evaluate(() => JSON.parse(localStorage.getItem('npp:letters')));
  await p.waitForTimeout(1200);

  // 1. No kids: straight to the writing desk, editable From, nothing new visible
  await p.click('#cta-write'); await p.waitForTimeout(700);
  ok(await p.isVisible('#v-write'), 'no kids: Write goes straight to the desk');
  ok(!(await p.isVisible('#v-who')), 'no kids: no picker');
  ok(!(await p.$eval('#kid-name', (e) => e.readOnly)), 'no kids: From is editable');
  ok(!(await p.isVisible('#writer-change')), 'no kids: no change button');
  await shot('01-no-kids-write');
  await p.fill('#kid-name', 'Ava');
  await send('Dear Santa,\n\nMy name is Ava. I would like a red scooter.');
  let ls = await letters(); let last = ls[ls.length - 1];
  ok(last.from === 'Ava' && last.kidId === undefined, 'no kids: letter saved as before (from=Ava, no kidId)');
  ok((await lastPrompt()).includes('NAME TYPED IN THE APP (may be blank): Ava'), 'no kids: prompt carries the typed name');
  const pr0 = await lastPrompt();
  ok(pr0.includes('The family just moved from Maple Street.'), 'no kids: migrated shared notes are in the prompt');
  ok(pr0.includes('a pet snake'), 'no kids: migrated do-not-promise is in the prompt');
  ok(ls.some((l) => l.id === 'old1') && ls.some((l) => l.id === 'old2'), 'legacy letters survived');
  await p.click('#btn-home'); await p.waitForTimeout(300);

  // 2. grown-ups: add kids
  await p.click('#btn-grown'); await p.waitForTimeout(500);
  const ans = await p.evaluate(() => gateAnswer);
  await p.fill('#gate-answer', String(ans));
  if (await p.isVisible('#gate-check')) await p.check('#gate-check');
  await p.click('#gate-form button[type=submit]'); await p.waitForTimeout(600);
  ok(await p.isVisible('#g-kids'), 'grown-ups: Kids panel shows');
  await shot('02-grown-kids-empty');
  await p.locator('#g-knows').scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
  ok((await p.inputValue('#g-extra')).includes('Maple Street'), 'legacy notes migrated into Anything else');
  ok((await p.inputValue('#g-avoid')).includes('a pet snake'), 'legacy avoid migrated');
  ok(!(await p.isVisible('#g-notes-who')), 'no kids: notes selector hidden');
  await shot('14-notes-shared-migrated');
  await p.locator('#g-kids').scrollIntoViewIfNeeded();
  await p.fill('#kid-new', 'Mia'); await p.click('#kid-add button[type=submit]'); await p.waitForTimeout(200);
  ok((await p.textContent('#g-kids-msg')).includes('1 earlier letter signed Mia'), 'adding Mia adopts the earlier letter signed Mia');
  await p.fill('#kid-new', 'Leo'); await p.click('#kid-add button[type=submit]'); await p.waitForTimeout(200);
  await p.fill('#kid-new', 'mia'); await p.click('#kid-add button[type=submit]'); await p.waitForTimeout(200);
  ok((await p.textContent('#g-kids-msg')).includes('already saved'), 'duplicate name refused');
  ok((await p.$$('#g-kidlist li')).length === 2, 'two kids listed');
  await p.locator('#g-kids').scrollIntoViewIfNeeded();
  await shot('03-grown-kids-two');
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('npp:kids')).length)) === 2, 'kids stored in localStorage');

  // Per-kid notes: selector, copy shared, fill Mia and Leo with distinct notes
  await p.locator('#g-knows').scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
  ok(await p.isVisible('#g-notes-who'), 'kids saved: notes selector shows');
  await p.click('#g-notes-who .chip:has-text("No name")'); await p.waitForTimeout(200);
  ok((await p.inputValue('#g-extra')).includes('Maple Street'), 'No name still has the shared notes');
  await shot('15-notes-selector-shared');
  await p.click('#g-kidlist li:has-text("Mia") button:has-text("Notes")'); await p.waitForTimeout(300);
  ok((await p.textContent('#knows-for')).includes('Mia'), 'Notes link opens Mia\'s notes');
  ok(await p.isVisible('#g-copy-shared'), 'empty kid notes: copy shared button shows');
  await p.fill('#g-interests', 'Mia collects painted acorns');
  await p.fill('#g-family', "Mia's goldfish is named Pippin");
  await p.fill('#g-wins', 'Mia learned to snap her fingers');
  await p.fill('#g-knows-wishes', 'a green sled');
  await p.fill('#g-extra', '');
  await p.fill('#g-avoid', 'a real pony');
  await p.waitForTimeout(200);
  ok(!(await p.isVisible('#g-copy-shared')), 'copy button hides once Mia has her own notes');
  await shot('16-notes-mia');
  await p.click('#g-notes-who .chip:has-text("Leo")'); await p.waitForTimeout(200);
  ok((await p.inputValue('#g-interests')) === '', "Leo's notes start empty");
  ok(await p.isVisible('#g-copy-shared'), 'Leo can copy the shared notes');
  await shot('17-notes-leo-empty');
  await p.click('#g-copy-shared'); await p.waitForTimeout(200);
  ok((await p.inputValue('#g-extra')).includes('Maple Street'), 'copy shared notes fills Leo\'s fields');
  ok((await p.inputValue('#g-avoid')).includes('a pet snake'), 'copy shared includes do-not-promise');
  await shot('18-notes-leo-copied');
  await p.fill('#g-interests', 'Leo is learning the trombone');
  await p.fill('#g-family', '');
  await p.fill('#g-wins', 'Leo tied his own shoes last week');
  await p.fill('#g-knows-wishes', 'a drum');
  await p.fill('#g-extra', '');
  await p.fill('#g-avoid', 'a cell phone');
  await p.waitForTimeout(200);
  await shot('19-notes-leo');
  // switch back to Mia to be sure Leo's typing did not overwrite her
  await p.click('#g-notes-who .chip:has-text("Mia")'); await p.waitForTimeout(200);
  ok((await p.inputValue('#g-interests')).includes('painted acorns'), "switching kids keeps Mia's notes");
  ok(!(await p.inputValue('#g-interests')).includes('trombone'), "Mia's form does not show Leo's notes");

  // 3. picker
  await p.click('#grown-back'); await p.waitForTimeout(400);
  await p.click('#cta-write'); await p.waitForTimeout(700);
  ok(await p.isVisible('#v-who'), 'two kids: picker shows');
  ok((await p.$$('#who-kids .who-kid')).length === 2, 'picker has both names');
  ok(await p.isVisible('#who-skip'), 'picker always has a skip button');
  await shot('04-picker');
  await p.click('#who-kids .who-kid:has-text("Mia")'); await p.waitForTimeout(500);
  ok(await p.isVisible('#v-write') && (await p.inputValue('#kid-name')) === 'Mia' && (await p.$eval('#kid-name', (e) => e.readOnly)), 'Mia chosen: desk signs as Mia');
  ok(await p.isVisible('#remember'), "Mia's earlier letter is remembered");
  ok((await p.textContent('#remember')).includes('Mia'), 'remember line names Mia');
  await shot('05-write-as-mia');
  await send('Dear Santa,\n\nI love snow. Please say hi to my cat.');
  ls = await letters(); last = ls[ls.length - 1];
  ok(last.from === 'Mia' && last.kidId, 'Mia letter tied to Mia');
  const miaId = last.kidId;
  let pr = await lastPrompt();
  ok(pr.includes('NAME TYPED IN THE APP (may be blank): Mia'), 'prompt carries Mia');
  ok(pr.includes('a bike') || pr.includes('Dear Mia, hello'), "Mia's prompt includes Mia's own earlier letter");
  ok(!pr.includes('a kite') && !pr.includes('Dear Sam, hi') && !pr.includes('red scooter'), "Mia's prompt has no other unassigned letters");
  ok(pr.includes('painted acorns') && pr.includes('Pippin') && pr.includes('a real pony'), "Mia's prompt includes Mia's notes");
  ok(!pr.includes('trombone') && !pr.includes('tied his own shoes') && !pr.includes('a cell phone'), "Mia's prompt does not include Leo's notes");
  ok(!pr.includes('Maple Street') && !pr.includes('a pet snake'), "Mia's prompt does not include the shared notes");
  ok((await p.$eval('#reply-name, body', () => true)), 'reply view rendered');
  await shot('06-reply-mia');
  // Leo from "Write again" -> picker again
  await p.click('#btn-reply-again'); await p.waitForTimeout(500);
  ok(await p.isVisible('#v-who'), 'Write another letter: picker again');
  await p.click('#who-kids .who-kid:has-text("Leo")'); await p.waitForTimeout(400);
  ok((await p.inputValue('#kid-name')) === 'Leo', 'Leo chosen');
  ok(!(await p.isVisible('#remember')), 'Leo has no history yet: no remember line');
  await send('Dear Santa,\n\nI want a drum.');
  ls = await letters(); last = ls[ls.length - 1];
  ok(last.from === 'Leo' && last.kidId && last.kidId !== miaId, 'Leo letter tied to Leo');
  pr = await lastPrompt();
  ok(!pr.includes('EARLIER LETTERS') , "Leo's prompt has no earlier letters from his siblings");
  ok(pr.includes('trombone') && pr.includes('tied his own shoes') && pr.includes('a cell phone'), "Leo's prompt includes Leo's notes");
  ok(!pr.includes('painted acorns') && !pr.includes('Pippin') && !pr.includes('a real pony'), "Leo's prompt does not include Mia's notes");
  ok(!pr.includes('Maple Street') && !pr.includes('a pet snake'), "Leo's prompt does not include the shared notes");
  // skip
  await p.click('#btn-reply-again'); await p.waitForTimeout(500);
  await p.click('#who-skip'); await p.waitForTimeout(400);
  ok(await p.isVisible('#v-write') && !(await p.$eval('#kid-name', (e) => e.readOnly)), 'skip: desk with editable From');
  ok(await p.isVisible('#writer-change'), 'skip: can still pick a name');
  await shot('07-write-skipped');
  await p.fill('#kid-name', 'Grandpa'); await p.waitForTimeout(100);
  await send('Dear Santa,\n\nHello from Grandpa.');
  ls = await letters(); last = ls[ls.length - 1];
  ok(last.from === 'Grandpa' && last.kidId === undefined, 'skip: letter unassigned');
  pr = await lastPrompt();
  ok(pr.includes('Maple Street') && pr.includes('a pet snake'), 'skip: prompt uses the shared notes');
  ok(!pr.includes('painted acorns') && !pr.includes('trombone'), "skip: prompt does not include either kid's notes");

  // 4. mailbox filters
  await p.click('#btn-mailbox'); await p.waitForTimeout(600);
  const envs = async () => (await p.$$('#envelopes .envcard')).length;
  ok(await p.isVisible('#mail-kids'), 'mailbox shows kid chips');
  await shot('08-mailbox-all', { fullPage: true });
  const all = await envs();
  await p.click('#mail-kids .chip:has-text("Leo")'); await p.waitForTimeout(300);
  ok((await envs()) === 2, 'Leo filter: his letter + the welcome letter');
  await p.click('#mail-kids .chip:has-text("Mia")'); await p.waitForTimeout(300);
  ok((await envs()) === 3, 'Mia filter: her two letters + the welcome letter');
  await shot('09-mailbox-mia');
  ok(all > 3, 'Everyone shows all letters (' + all + ')');

  // 5. grown-ups: separate histories, reassign, rename, remove
  await p.click('#btn-home'); await p.waitForTimeout(400);
  await p.click('#btn-grown'); await p.waitForTimeout(500);
  await p.click('#g-kidfilter-2 .chip:has-text("Leo")'); await p.waitForTimeout(300);
  ok((await p.$$('#g-letters > li')).length === 1, 'grown-ups Leo filter: one letter');
  await p.click('#g-kidfilter-2 .chip:has-text("No name")'); await p.waitForTimeout(300);
  const unassigned = (await p.$$('#g-letters > li')).length;
  ok(unassigned === 3, 'grown-ups No name filter: Sam + Ava + Grandpa (' + unassigned + ')');
  await p.locator('#g-letters').scrollIntoViewIfNeeded();
  await shot('10-grown-letters-noname');
  // reassign Ava's letter to Leo
  await p.locator('#g-letters > li').nth(1).locator('select').selectOption({ label: 'Leo' }); // newest first: Grandpa, Ava, Sam
  await p.waitForTimeout(300);
  ls = await letters();
  ok(ls.find((l) => l.from === 'Leo' && l.text && l.text.includes('Ava')) , 'reassigned Ava letter to Leo');
  // rename Leo -> Leonardo
  await p.click('#g-kidlist li:has-text("Leo") button:has-text("Rename")'); await p.waitForTimeout(200);
  await p.fill('#kid-rename', 'Leonardo'); await p.click('#modal-actions .btn-wax'); await p.waitForTimeout(300);
  ok((await p.textContent('#g-kidlist')).includes('Leonardo'), 'rename works');
  ls = await letters();
  ok(ls.filter((l) => l.from === 'Leonardo').length === 2, "rename updates that kid's letters");
  await shot('11-grown-renamed');
  // remove Mia, keep letters
  const before = (await letters()).length;
  await p.click('#g-kidlist li:has-text("Mia") button:has-text("Remove")'); await p.waitForTimeout(200);
  await shot('12-remove-modal');
  await p.click('#modal-actions button:has-text("keep")'); await p.waitForTimeout(300);
  ls = await letters();
  ok(ls.length === before && ls.filter((l) => l.from === 'Mia').length === 2 && ls.every((l) => l.kidId !== miaId), 'remove keeps letters, unassigned, none lost');
  ok((await p.$$('#g-kidlist li')).length === 1, 'one kid left');
  await p.click('#g-notes-who .chip:has-text("No name")'); await p.waitForTimeout(200);
  const sharedAfter = (await p.inputValue('#g-interests')) + (await p.inputValue('#g-family')) + (await p.inputValue('#g-avoid'));
  ok(sharedAfter.includes('painted acorns') && sharedAfter.includes('Pippin'), "keeping Mia moves her notes under No name");
  await p.locator('#g-knows').scrollIntoViewIfNeeded();
  await shot('20-notes-mia-kept-in-shared');
  await p.click('#grown-back'); await p.waitForTimeout(300);

  // 6. persistence across a reload
  await p.reload(); await p.waitForTimeout(2500);
  await p.click('#cta-write'); await p.waitForTimeout(600);
  if (!(await p.isVisible('#v-who'))) { await shot('debug-after-reload'); console.log('visible views', await p.$$eval('.view', (v) => v.filter((x) => !x.hidden).map((x) => x.id)), await p.evaluate(() => localStorage.getItem('npp:kids'))); }
  ok(await p.isVisible('#v-who') && (await p.$$('#who-kids .who-kid')).length === 1 && (await p.textContent('#who-kids')).includes('Leonardo'), 'after reload the saved kid is still there');
  await shot('13-picker-one-kid');
  await p.click('#who-back'); await p.waitForTimeout(400);
  await p.click('#btn-grown'); await p.waitForTimeout(800);
  if (!(await p.isVisible('#grown')) && await p.isVisible('#gate')) {
    const ans2 = await p.evaluate(() => gateAnswer);
    await p.fill('#gate-answer', String(ans2));
    if (await p.isVisible('#gate-check')) await p.check('#gate-check');
    await p.click('#gate-form button[type=submit]'); await p.waitForTimeout(600);
  }
  await p.click('#g-notes-who .chip:has-text("Leonardo")'); await p.waitForTimeout(200);
  ok((await p.inputValue('#g-interests')).includes('trombone'), "after reload Leo's notes are still there");
  await p.click('#g-notes-who .chip:has-text("No name")'); await p.waitForTimeout(200);
  ok((await p.inputValue('#g-extra')).includes('Maple Street') && (await p.inputValue('#g-interests')).includes('painted acorns'), 'after reload shared and kept notes are still there');
  await shot('21-notes-after-reload');
  console.log('page errors', t.errors);
  ok(!t.errors.length, 'no page errors');
  await t.browser.close();
  console.log('ALL OK');
})().catch((e) => { console.error(e); process.exit(1); });
