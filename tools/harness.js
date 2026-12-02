// Shared test harness: opens dist/index.html in headless Chrome with local fonts and a mock Claude runtime.
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs = require('fs'), path = require('path');
const V = path.join(__dirname, '..', 'node_modules'); // npm i -D @fontsource-variable/fraunces @fontsource/nunito @fontsource/patrick-hand
const FONT_FILES = {
  'fraunces.woff2': V + '/@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2',
  'fraunces-i.woff2': V + '/@fontsource-variable/fraunces/files/fraunces-latin-full-italic.woff2',
  'nunito-500.woff2': V + '/@fontsource/nunito/files/nunito-latin-500-normal.woff2',
  'nunito-700.woff2': V + '/@fontsource/nunito/files/nunito-latin-700-normal.woff2',
  'nunito-800.woff2': V + '/@fontsource/nunito/files/nunito-latin-800-normal.woff2',
  'patrick.woff2': V + '/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2',
};
const FONT_CSS = `
@font-face{font-family:'Fraunces';font-style:normal;font-weight:100 900;src:url(https://fonts.gstatic.com/l/fraunces.woff2) format('woff2');}
@font-face{font-family:'Fraunces';font-style:italic;font-weight:100 900;src:url(https://fonts.gstatic.com/l/fraunces-i.woff2) format('woff2');}
@font-face{font-family:'Nunito';font-weight:500;src:url(https://fonts.gstatic.com/l/nunito-500.woff2) format('woff2');}
@font-face{font-family:'Nunito';font-weight:700;src:url(https://fonts.gstatic.com/l/nunito-700.woff2) format('woff2');}
@font-face{font-family:'Nunito';font-weight:800;src:url(https://fonts.gstatic.com/l/nunito-800.woff2) format('woff2');}
@font-face{font-family:'Patrick Hand';font-weight:400;src:url(https://fonts.gstatic.com/l/patrick.woff2) format('woff2');}`;
const CANNED = `@@READ
name: Mia
age: 6
wishes: a red bicycle | a puppy | snow on christmas
saw: A letter with a great big bike and a question about Rudolph!
transcript: Dear Santa, my name is Mia. I am 6. I would like a red bicycle and a puppy. Does Rudolph like carrots? [a drawing of a bicycle]
@@DRAW
a red bicycle
@@LETTER
Dear Mia,

Your letter made my whole beard wiggle! A red bicycle and a puppy, what a fine pair of wishes. The elves have written both down in the big green book.

You asked if Rudolph likes carrots. He does! He crunches them so loudly that Mrs. Claus wears earmuffs at breakfast.

I heard you learned to ride without training wheels this fall. That took real courage, and I am proud of you.

With love and jingle bells,
@@PS
Blitzen says he would like a turn on the bicycle too.
@@MISSIONS
Share your crayons with a friend
Help set the table tonight
Give someone a big hug
@@TITLE
Chief Carrot Counter
@@NOTE
Mia asked for a red bicycle and a puppy, and wanted to know whether Rudolph likes carrots.`;
const DOODLE = `M30 70 A14 14 0 1 0 30.1 70
M72 70 A14 14 0 1 0 72.1 70
M30 70 L44 44 L64 44 L72 70
M44 44 L52 70 L30 70
M52 70 L64 44
M40 40 L50 40
M64 44 L62 34 L70 32`;
function mock(opts) {
  return `(() => {
    const O = ${JSON.stringify(opts)};
    window.__calls = [];
    const sample = (input, o = {}) => new Promise((resolve, reject) => {
      window.__calls.push({ input: typeof input === 'string' ? input : JSON.stringify(input), tier: o.modelTier, images: o.images ? o.images.length : 0 });
      if (O.fail) return setTimeout(() => reject({ code: O.fail, message: 'mock' }), 300);
      if (/short P\.P\.S\./.test(input)) return setTimeout(() => { const a = 'You asked how fast the sleigh goes. Faster than a shooting star, but only when Comet has had his oats!'; if (o.onText) o.onText({ text: a, delta: a }); resolve({ text: a, truncated: false }); }, 900);
      const isDoodle = /pen doodle/.test(input);
      const full = isDoodle ? O.doodle : O.canned;
      if (isDoodle) return setTimeout(() => resolve({ text: full, truncated: false }), O.doodleDelay || 1500);
      let i = 0; const step = () => { i = Math.min(full.length, i + (O.chunk || 24)); if (o.onText) o.onText({ text: full.slice(0, i), delta: '' }); if (i >= full.length) resolve({ text: full, truncated: false }); else setTimeout(step, O.tick || 60); };
      setTimeout(step, O.think || 400);
    });
    sample.limits = async () => ({ maxPromptBytes: 262144, images: { maxCount: 4, maxInputBytes: 2e7, mediaTypes: ['image/jpeg', 'image/png'] } });
    window.__nppCaps = { sample: O.noSample ? null : sample, tts: null, downloads: null, dictation: null };
  })();`;
}
async function open({ width = 390, height = 844, dpr = 2, mockOpts = {}, noMock = false, reduced = false, storage = null } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: width < 900, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await ctx.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: FONT_CSS }));
  await ctx.route('https://fonts.gstatic.com/**', (r) => { const f = FONT_FILES[r.request().url().split('/').pop()]; if (f && fs.existsSync(f)) r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*' } }); else r.abort(); });
  fs.mkdirSync(path.join(__dirname, '..', 'shots'), { recursive: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  if (!noMock) await page.addInitScript(mock(Object.assign({ canned: CANNED, doodle: DOODLE }, mockOpts)));
  if (storage) await page.addInitScript((s) => { for (const k in s) localStorage.setItem(k, s[k]); }, storage);
  // The public site asks a grown-up before the first letter. Tests already agreed.
  if (!process.env.NO_CONSENT) await page.addInitScript(() => { localStorage.setItem('npp:consent', JSON.stringify({ v: 1, at: 1 })); });
  await page.goto('file://' + path.join(__dirname, '..', 'dist', 'index.html'));
  return { browser, page, errors, shot: (name, o = {}) => page.screenshot(Object.assign({ path: path.join(__dirname, '..', 'shots', name + '.png') }, o)) };
}
module.exports = { open, CANNED, DOODLE };
