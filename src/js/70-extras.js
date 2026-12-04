/* ---------- Extras: missions, the Nice List, certificate, mailbox, grown-ups ---------- */
const STAR_SVG = '<svg class="star" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4l4.6 10.4 11.4 1.1-8.6 7.6 2.5 11.1L20 28.5l-9.9 5.7 2.5-11.1L4 15.5l11.4-1.1z"/></svg>';

function renderMissions(letter) {
  const reply = letter.reply, box = $('#missions'), list = $('#mission-list');
  const ms = (reply.missions || []).slice(0, 3);
  box.hidden = !ms.length; if (!ms.length) return;
  letter.done = letter.done || [false, false, false];
  list.textContent = '';
  const sync = () => {
    const n = letter.done.filter(Boolean).length;
    $$('#sleigh-meter i').forEach((b, i) => b.classList.toggle('on', i < n));
    $('#missions-done').hidden = n < ms.length;
  };
  ms.forEach((m, i) => {
    const b = el('button', { class: 'mission', type: 'button', 'aria-pressed': letter.done[i] ? 'true' : 'false' });
    b.innerHTML = STAR_SVG; b.append(el('span', { text: m }));
    b.addEventListener('click', () => {
      letter.done[i] = !letter.done[i]; b.setAttribute('aria-pressed', letter.done[i]); saveLetters(); sync();
      if (letter.done[i]) { const r = b.getBoundingClientRect(); Sound.chime(3 + i * 2); FX.burst(r.left + 28, r.top + r.height / 2, 14); if (letter.done.slice(0, ms.length).every(Boolean)) { Sound.fanfare(); FX.confetti(); Scene.flySleigh(); checkStamps(); } }
    });
    list.append(el('li', null, b));
  });
  sync();
}

/* ----- The Nice List ----- */
const LIST_NAMES = ['Aiden', 'Mia', 'Noah', 'Sofia', 'Liam', 'Zoe', 'Mateo', 'Aria', 'Kai', 'Luna', 'Omar', 'Nora', 'Leo', 'Ivy', 'Hugo', 'Maya', 'Ravi', 'Elsa', 'Theo', 'Yuki', 'Amara', 'Finn', 'Lucia', 'Jonah', 'Priya', 'Ezra', 'Ines', 'Kofi', 'Hana', 'Mila', 'Dante', 'Freya', 'Tariq', 'Wren', 'Santiago', 'Ada'];
const LIST_WHY = ['shares snacks', 'feeds the cat', 'great at high fives', 'says please', 'sets the table', 'kind to bugs', 'brave at the dentist', 'helps find lost socks', 'tells good jokes', 'waters the plants', 'hugs grandma', 'reads to little brother', 'tidies the blocks', 'waves at neighbors'];
let listLetter = null;
async function openNiceList(letter) {
  Track.ev('nicelist_opened');
  listLetter = letter;
  let name = whoOf(letter) || S.name;
  if (!name) {
    const inp = el('input', { type: 'text', id: 'ask-name', maxlength: 24, placeholder: 'first name', autocomplete: 'off', style: 'width:100%;min-height:52px;border-radius:12px;border:2px solid rgba(238,243,255,.5);background:rgba(10,21,51,.6);color:#eef3ff;font:inherit;font-size:1.3rem;padding:0 14px' });
    const ok = await modal({ title: 'Whose name should the elves look for?', body: el('div', null, [el('label', { for: 'ask-name', class: 'sr-only', text: 'First name' }), inp]), actions: [{ label: 'Check the list', value: true, primary: true }] });
    name = inp.value.trim(); if (!ok || !name) return;
    letter.reply.name = name; saveLetters();
  }
  show('list');
  const roll = $('#roll'), ul = $('#roll-names'); roll.classList.remove('found'); ul.textContent = ''; ul.style.transition = 'none'; ul.style.transform = 'translateY(0)';
  $('#cert-wrap').hidden = true; $('#list-actions').hidden = true; $('#list-verdict').textContent = ''; $('#list-title').textContent = 'Checking the Nice List';
  const r = rng(hashStr(name) + 3), names = LIST_NAMES.filter((n) => n.toLowerCase() !== name.toLowerCase()).sort(() => r() - 0.5).slice(0, 30), target = 26;
  names.splice(target, 0, name);
  names.forEach((n, i) => ul.append(el('li', { class: i === target ? 'you' : '' }, [el('span', { text: n }), el('small', { text: i === target ? 'checked twice' : LIST_WHY[Math.floor(r() * LIST_WHY.length)] })])));
  const rowH = 57, end = -(target * rowH - (228 - rowH) / 2);
  const dur = reduceMotion() ? 0.01 : 4.2;
  await sleep(350); if (view !== 'list') return;
  ul.style.transition = `transform ${dur}s cubic-bezier(.12,.6,.08,1)`; ul.style.transform = `translateY(${end}px)`;
  if (dur > 1) for (let i = 0; i < 16; i++) setTimeout(() => { if (view === 'list') Sound.chime(i % 8); }, 70 * i + i * i * 13);
  await sleep(dur * 1000 + 250); if (view !== 'list') return;
  roll.classList.add('found'); Sound.fanfare(); FX.confetti(110);
  const title = (letter.reply && letter.reply.title) || 'Keeper of Kind Deeds';
  $('#list-title').textContent = `${name} is on the Nice List`;
  $('#list-verdict').textContent = `Checked twice. Honorary title: ${title}. Elf name: ${elfName(hashStr(name.toLowerCase()) + 17)}.`;
  await sleep(reduceMotion() ? 10 : 1300); if (view !== 'list') return;
  drawCertificate($('#cert'), name, title, letter);
  $('#cert-wrap').hidden = false; $('#list-actions').hidden = false;
  Cap.get('downloads').then((d) => { $('#btn-cert-save').textContent = d ? 'Save the certificate' : 'Open the certificate to save it'; });
}
function strokeText(g, text, hand, size, cx, y, color, widthK = 1) { // centered stroke-font text on any canvas
  const doc = new InkDoc({ width: 3000, seed: hashStr(text) }); doc.text({ text, hand, size, color, widthK }); doc.finish();
  let x0 = 1e9, x1 = -1e9; for (const s of doc.strokes) for (let i = 0; i < s.p.length; i += 2) { x0 = Math.min(x0, s.p[i]); x1 = Math.max(x1, s.p[i]); }
  g.save(); g.translate(cx - (x0 + x1) / 2, y - size * 0.86); paintDoc(g, doc, doc.strokes.length, 0); g.restore();
  return x1 - x0;
}
function paperFill(g, W, H) {
  const bg = g.createRadialGradient(W / 2, H * 0.4, 50, W / 2, H / 2, W * 0.75); bg.addColorStop(0, '#fbf3df'); bg.addColorStop(1, '#ecd9ae'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const r = rng(11); g.fillStyle = 'rgba(120,84,30,.05)'; for (let i = 0; i < W * H / 900; i++) g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
}
function sealDraw(g, x, y, R2, color = '#c5372c', dark = '#8f1f18', mono = true) {
  g.save(); g.translate(x, y); g.fillStyle = dark; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, rr = R2 * (1 + 0.07 * Math.sin(a * 7) + 0.04 * Math.sin(a * 13 + 1)); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill();
  g.fillStyle = color; g.beginPath(); g.arc(0, 0, R2 * 0.72, 0, TAU); g.fill(); g.strokeStyle = dark; g.lineWidth = R2 * 0.05; g.stroke();
  if (!mono) { g.restore(); return; }
  g.strokeStyle = 'rgba(255,225,210,.85)'; g.lineWidth = R2 * 0.1; g.lineCap = 'round'; g.beginPath(); const k = R2 / 40; g.moveTo(8 * k, -9 * k); g.bezierCurveTo(6 * k, -13 * k, -5 * k, -14 * k, -6 * k, -8 * k); g.bezierCurveTo(-7 * k, -1 * k, 8 * k, -3 * k, 7 * k, 4 * k); g.bezierCurveTo(6 * k, 10 * k, -5 * k, 10 * k, -8 * k, 5 * k); g.stroke(); g.restore();
}
function drawCertificate(c, name, title, letter) {
  const g = c.getContext('2d'), W = c.width, H = c.height;
  g.setTransform(1, 0, 0, 1, 0, 0); paperFill(g, W, H);
  // candy-stripe airmail border, then gold rules
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(34, 34, W - 68, H - 68); g.clip('evenodd');
  for (let i = -H, n = 0; i < W + H; i += 44, n++) { g.fillStyle = n % 2 ? '#1d5a45' : '#c5372c'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 22, 0); g.lineTo(i + 22 - H, H); g.lineTo(i - H, H); g.fill(); }
  g.restore();
  g.strokeStyle = '#b08332'; g.lineWidth = 4; g.strokeRect(52, 52, W - 104, H - 104); g.lineWidth = 1.5; g.strokeRect(64, 64, W - 128, H - 128);
  const star = (x, y, r2) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r2 * 0.45 : r2; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  g.fillStyle = '#b08332'; [[92, 92], [W - 92, 92], [92, H - 92], [W - 92, H - 92]].forEach(([x, y]) => star(x, y, 16));
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#1d5a45'; g.font = 'italic 500 38px Fraunces, Georgia, serif'; g.fillText('North Pole Department of Lists', W / 2, 168);
  g.fillStyle = '#8f1f18'; g.font = '700 92px Fraunces, Georgia, serif'; g.fillText('Official Nice List', W / 2, 276);
  g.fillStyle = '#3a3324'; g.font = '600 32px Nunito, Avenir, sans-serif'; g.fillText('This certifies that', W / 2, 356);
  let size = 170; const maxW = W - 360; const measure = new InkDoc({ width: 5000, seed: 1 }); measure.text({ text: name, hand: 'sign', size }); let wN = 0; for (const s of measure.strokes) for (let i = 0; i < s.p.length; i += 2) wN = Math.max(wN, s.p[i]); if (wN > maxW) size *= maxW / wN;
  const nw = strokeText(g, name, 'sign', size, W / 2, 520, INK, 1.1);
  g.strokeStyle = '#b08332'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - Math.max(nw / 2 + 40, 240), 562); g.lineTo(W / 2 + Math.max(nw / 2 + 40, 240), 562); g.stroke();
  g.fillStyle = '#3a3324'; g.font = '600 32px Nunito, Avenir, sans-serif'; g.fillText('has been checked twice and is known across the North Pole as', W / 2, 632);
  g.fillStyle = '#8f1f18'; let fs = 68; g.font = `italic 600 ${fs}px Fraunces, Georgia, serif`; while (g.measureText(title).width > W - 320 && fs > 34) { fs -= 4; g.font = `italic 600 ${fs}px Fraunces, Georgia, serif`; } g.fillText(title, W / 2, 722);
  const year = new Date(letter.ts || Date.now()).getFullYear() + (new Date(letter.ts || Date.now()).getMonth() === 11 && new Date(letter.ts || Date.now()).getDate() > 25 ? 1 : 0);
  g.fillStyle = '#3a3324'; g.font = '600 32px Nunito, Avenir, sans-serif'; g.fillText(`and holds a place on the Nice List for Christmas ${year}.`, W / 2, 792);
  // signature, seal, number
  strokeText(g, 'Santa Claus', 'sign', 84, 370, 950, INK_RED, 0.9);
  g.strokeStyle = '#3a3324'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(190, 978); g.lineTo(550, 978); g.stroke();
  g.fillStyle = '#3a3324'; g.font = '700 24px Nunito, Avenir, sans-serif'; g.fillText('Santa Claus, 1 Reindeer Lane', 370, 1012);
  sealDraw(g, W / 2, 930, 84, '#e0b043', '#b08332', false); g.fillStyle = '#7a5410'; star(W / 2, 930, 30);
  const no = 'NP-' + year + '-' + String(hashStr(name + letter.id) % 100000).padStart(5, '0'), d = new Date(letter.ts || Date.now());
  g.font = '700 24px Nunito, Avenir, sans-serif'; g.fillStyle = '#3a3324'; g.fillText('Certificate No. ' + no, W - 370, 950); g.fillText(`${ordinal(d.getDate())} of ${MONTHS[d.getMonth()]}, ${d.getFullYear()}`, W - 370, 986);
  g.strokeStyle = '#3a3324'; g.beginPath(); g.moveTo(W - 550, 1004); g.lineTo(W - 190, 1004); g.stroke();
}
async function offerPicture(canvas, filename, title) {
  Track.ev('keepsake_saved', { kind: /certificate/.test(filename) ? 'certificate' : 'letter' });
  const blob = await canvasBlob(canvas, 'image/png');
  const d = await Cap.get('downloads');
  if (d && blob) {
    try { await d.save({ filename, data: blob }); toast('Saved.'); return; }
    catch (e) { if (e && e.code === 'declined') return; if (e && e.code === 'rate_limited') { toast('One moment, then try again.'); return; } }
  }
  const img = el('img', { src: canvas.toDataURL('image/png'), alt: title });
  modal({ title, body: el('div', null, [img, el('p', { text: 'Press and hold the picture (or right-click it) to save or share it.', style: 'margin-top:12px;color:#b9c6ea' })]) });
}
function letterPicture(letter) {
  const reply = letter.reply, W = 1200, pad = 120, hand = S.settings.hand === 'print' ? 'print' : 'script', size = 46;
  const doc = new InkDoc(Object.assign({ width: W - pad * 2, seed: letter.seed || 5 }, inkPads(size)));
  doc.text({ text: dateLine(letter.ts), hand: 'print', size: size * 0.6, align: 'right', color: INK_SOFT });
  const my = { doc, size, w: W - pad * 2, hand, letter, body: doc.text({ hand, size, gap: size * 0.55, color: INK }) };
  doc.append(my.body, reply.letter); signReplyDoc(my); closeReplyDoc(my, reply, reply.polys);
  const top = 300, H = Math.ceil(top + doc.height + 310);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  paperFill(g, W, H);
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(22, 22, W - 44, H - 44); g.clip('evenodd');
  for (let i = -H, n = 0; i < W + H; i += 28, n++) { g.fillStyle = n % 2 ? '#1d5a45' : '#c5372c'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 14, 0); g.lineTo(i + 14 - H, H); g.lineTo(i - H, H); g.fill(); }
  g.restore();
  g.strokeStyle = '#b08332'; g.lineWidth = 3; g.strokeRect(36, 36, W - 72, H - 72); g.lineWidth = 1.2; g.strokeRect(46, 46, W - 92, H - 92);
  const fromName = letter.voice === 'elf' ? (letter.elf || 'A North Pole elf') : 'Santa Claus';
  g.textAlign = 'center'; g.fillStyle = INK_RED; let nameSize = letter.voice === 'elf' ? 48 : 64;
  g.font = `italic 600 ${nameSize}px Fraunces, Georgia, serif`;
  while (g.measureText(fromName).width > W - 280 && nameSize > 28) { nameSize -= 2; g.font = `italic 600 ${nameSize}px Fraunces, Georgia, serif`; }
  g.fillText(fromName, W / 2, 160);
  g.font = '700 24px Nunito, Avenir, sans-serif'; g.fillStyle = 'rgba(138,42,32,.85)'; g.fillText('1 Reindeer Lane, North Pole H0H 0H0', W / 2, 204);
  g.strokeStyle = 'rgba(138,42,32,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(pad, 240); g.lineTo(W - pad, 240); g.stroke();
  g.save(); g.translate(pad, top); paintDoc(g, doc, doc.strokes.length, 0); g.restore();
  sealDraw(g, pad + 70, H - 205, 62);
  g.textAlign = 'left'; g.fillStyle = 'rgba(21,57,43,.7)'; g.font = '700 24px Nunito, Avenir, sans-serif'; g.fillText('Penned and sealed at North Pole Quill', pad + 160, H - 197);
  const d = new Date(letter.ts || Date.now());
  drawPostmark(g, W - 200, H - 225, 74, MON3[d.getMonth()] + ' ' + d.getDate());
  /* credit line, bottom center: small but readable when the picture is shown at phone width */
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(138,42,32,.88)'; g.font = '800 32px Nunito, Avenir, sans-serif';
  g.fillText('northpolequill.com', W / 2, H - 78);
  return c;
}
function drawPostmark(g, x, y, r, dateStr) {
  g.save(); g.translate(x, y); g.rotate(-0.18);
  g.strokeStyle = 'rgba(39,48,90,.75)'; g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(39,48,90,.82)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 15px Nunito, Avenir, sans-serif'; g.fillText('NORTH POLE', 0, -16);
  g.font = '800 20px Nunito, Avenir, sans-serif'; g.fillText(dateStr, 0, 8);
  g.font = '800 13px Nunito, Avenir, sans-serif'; g.fillText('QUILL POST', 0, 30);
  g.restore();
}
function saveLetterPicture(letter) { offerPicture(letterPicture(letter), 'letter-from-santa.png', 'Your letter from Santa'); }

/* ----- mailbox ----- */
function openMailbox() {
  Track.ev('mailbox_opened');
  show('mailbox');
  renderMailbox();
}
function renderMailbox() {
  const ul = $('#envelopes'); ul.textContent = '';
  renderKidFilter($('#mail-kids'), 'mFilter', renderMailbox);
  const letters = S.letters.filter((l) => l.reply && (l.welcome || passesFilter(l, 'mFilter'))).slice().reverse();
  $('#mailbox-sub').textContent = letters.length === 1 ? 'One letter from Santa. Tap it to open.' : `${letters.length} letters from Santa. Tap one to open it.`;
  for (const l of letters) {
    const d = new Date(l.ts), who = whoOf(l);
    const b = el('button', { class: 'envcard' + (l.read ? '' : ' unread'), type: 'button', 'aria-label': `Letter from Santa${who ? ' to ' + who : ''}, ${MONTHS[d.getMonth()]} ${d.getDate()}${l.read ? '' : ', new'}` }, [
      (() => { const st = el('span', { class: 'stampette', 'aria-hidden': 'true' }); st.innerHTML = '<svg viewBox="0 0 60 72"><rect x="5" y="5" width="50" height="62" fill="#1d5a45"/><path d="M30 14l11 16h-6l9 13h-9l8 11H17l8-11h-9l9-13h-6z" fill="#f7ecd4"/><rect x="27" y="54" width="6" height="8" fill="#f7ecd4"/></svg>'; return st; })(),
      el('span', { class: 'pm' }, [el('span', { text: 'North Pole' }), el('b', { text: MON3[d.getMonth()] + ' ' + d.getDate() }), el('span', { text: 'Air mail' })]),
      el('span', { class: 'to', text: who ? 'To ' + who : 'To you' }),
      el('span', { class: 'from', text: l.welcome ? 'A welcome from Santa Claus' : 'From Santa Claus, North Pole' }),
    ]);
    b.addEventListener('click', () => { Sound.paper(); openReply(l, { watch: !l.read }); });
    ul.append(el('li', null, b));
  }
  renderAlbum();
}

/* ----- grown-ups ----- */
/* One line adds a friend. Shown only after the grown-up gate, never on a child's screen. */
const FRIENDS = [
  { name: 'Shelf & Sage', text: 'Free Letter to Santa printable', href: 'https://shelfandsage.com/letter-to-santa-printable' },
];
/* "More things built by Dalton", grown-ups area only. One object adds a project. */
const MORE_UTM = 'utm_source=northpolequill&utm_medium=referral&utm_campaign=more_from_dalton';
const MORE_PROJECTS = [
  { id: 'embive', name: 'Embive', href: 'https://embive.com', text: 'A free app I built for myself, because I\'m terrible at remembering occasions, getting gifts, and doing those things for people. It reminds me of every occasion, gives gift ideas, and nudges me to do the little things. On the App Store and Google Play.' },
  { id: 'dogdoodles', name: 'Dog Doodles Co', href: 'https://dogdoodlesco.com', text: 'Funny dog pun shirts. It started with a Shih Tzu shirt I made for a Secret Santa.' },
];
function moreHref(href) { return href + (href.includes('?') ? '&' : '?') + MORE_UTM; }
function renderMore() {
  const list = $('#g-more-list'); if (!list) return;
  list.textContent = '';
  for (const p of MORE_PROJECTS) {
    const a = el('a', { href: moreHref(p.href), target: '_blank', rel: 'noopener', text: p.name });
    const tap = () => Track.ev('more_click', { to: p.id });
    a.addEventListener('click', tap); a.addEventListener('auxclick', tap);
    list.append(el('li', null, [el('div', { class: 'more-name' }, [a]), el('p', { text: p.text })]));
  }
}
let gateAnswer = 0, grownFocus = null;
function renderFriends() {
  const box = $('#g-friends'), list = $('#g-friends-list');
  if (!box || !list) return;
  list.textContent = '';
  const friends = FRIENDS.filter((f) => f && f.name && /^https?:\/\//i.test(f.href || ''));
  box.hidden = !friends.length;
  for (const f of friends) {
    list.append(el('li', null, [
      el('a', { href: f.href, target: '_blank', rel: 'noopener', text: f.name }),
      f.text ? el('span', { text: f.text }) : null,
    ]));
  }
}
function openGrown(opts) {
  if (opts && opts.focus) grownFocus = opts.focus;
  Track.ev('grown_opened');
  show('grown');
  if (!openGrown.ok) { const q = grownUpQuestion(); gateAnswer = q.a; $('#gate-q').textContent = q.q; $('#gate-answer').value = ''; $('#gate-msg').textContent = ''; $('#gate-check').checked = false; const ok = agreed(); $('#gate-agree').hidden = ok; $('#gate-agreed').hidden = !ok; $('#gate').hidden = false; $('#grown').hidden = true; }
  else renderGrown();
}
function focusGrownTarget() {
  if (grownFocus !== 'cocoa' && grownFocus !== 'more') return;
  const n = $(grownFocus === 'more' ? '#g-more' : '#g-cocoa');
  if (!n || $('#grown').hidden) return;
  const more = grownFocus === 'more';
  grownFocus = null;
  setTimeout(() => { n.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }); if (more) n.focus({ preventScroll: true }); }, 50);
}
function quillHintSeen() {
  try { return sessionStorage.getItem('npp:quillhint') === '1'; } catch (e) { return true; }
}
function markQuillHint() {
  try { sessionStorage.setItem('npp:quillhint', '1'); } catch (e) {}
}
function hideQuillHint() {
  const n = $('#quill-hint'); if (n) n.hidden = true;
}
function showQuillHint(letter) {
  const n = $('#quill-hint'); if (!n) return;
  if (!letter || letter.welcome || (letter.reply && letter.reply.standby) || quillHintSeen()) { n.hidden = true; return; }
  n.hidden = false;
  markQuillHint();
  Track.ev('donate_hint', { act: 'shown' });
}
function openGrownDonate() {
  hideQuillHint();
  markQuillHint();
  Track.ev('donate_hint', { act: 'click' });
  openGrown({ focus: 'cocoa' });
}
function openGrownMore() {
  Track.ev('more_link');
  openGrown({ focus: 'more' });
}
function syncSettings() {
  for (const seg of $$('[data-setting]')) for (const b of $$('.seg-btn', seg)) b.setAttribute('aria-checked', (S.settings[seg.dataset.setting] || 'daily') === b.dataset.val);
}
function renderGrown() {
  $('#gate').hidden = true; $('#grown').hidden = false;
  renderFriends(); renderMore();
  let seen = false; for (const l of S.letters) if (l.reply && /^heads up/i.test(l.reply.note || '') && !l.noteSeen) { l.noteSeen = true; seen = true; } if (seen) { saveLetters(); updateHeadsUp(); }
  syncKnowsForm(); syncSettings();
  const wl = $('#g-wishes'); wl.textContent = '';
  renderKidList(); renderKidFilter($('#g-kidfilter'), 'gFilter', renderGrown); renderKidFilter($('#g-kidfilter-2'), 'gFilter', renderGrown);
  const real = S.letters.filter((l) => l.reply && !l.welcome && passesFilter(l, 'gFilter')).slice().reverse();
  const wishes = []; for (const l of real) for (const w of (l.reply.wishes || [])) wishes.push([w, l]);
  if (!wishes.length) wl.append(el('li', { class: 'empty', text: S.gFilter === 'all' ? 'No wishes yet. They appear here after the first letter.' : 'No wishes here yet.' }));
  for (const [w, l] of wishes) { const d = new Date(l.ts); wl.append(el('li', null, [el('span', { text: w }), el('span', { text: `${whoOf(l) || 'unsigned'}, ${MON3[d.getMonth()][0] + MON3[d.getMonth()].slice(1).toLowerCase()} ${d.getDate()}` })])); }
  $('#g-copy').hidden = !wishes.length;
  const gl = $('#g-letters'); gl.textContent = '';
  if (!real.length) gl.append(el('li', { class: 'empty', text: S.gFilter === 'all' ? 'No letters have been sent yet.' : 'No letters here yet.' }));
  for (const l of real) {
    const d = new Date(l.ts), note = l.reply.note || '', heads = /^heads up/i.test(note);
    gl.append(el('li', null, [
      el('div', { class: 'gl-head' }, [el('span', { text: `${whoOf(l) || 'Unsigned'}'s letter` }), el('span', { text: `${MONTHS[d.getMonth()]} ${d.getDate()}` })]),
      note ? el('div', { class: 'gl-note' + (heads ? ' headsup' : ''), text: note }) : null,
      l.reply.transcript ? el('div', { class: 'gl-tx', text: l.reply.transcript.slice(0, 400) }) : null,
      l.reply.standby ? el('div', { class: 'gl-note', text: 'This reply was a standby letter (the AI helper was not reachable).' }) : null,
      S.kids.length ? kidPicker(l) : null,
      el('div', { class: 'gl-actions' }, [
        el('button', { class: 'linkbtn', type: 'button', text: 'Open', onclick: () => openReply(l, {}) }),
        el('button', { class: 'linkbtn', type: 'button', text: 'Delete', onclick: async () => { const ok = await modal({ title: 'Delete this letter?', body: 'The letter and Santa\'s reply will be removed from this device.', actions: [{ label: 'Keep it', value: false }, { label: 'Delete', value: true, primary: true }] }); if (ok) { S.letters = S.letters.filter((x) => x !== l); saveLetters(); updateMailBadge(); renderGrown(); } } }),
      ]),
    ]));
  }
  Cap.get('sample').then((s) => { $('#ai-status').textContent = s ? 'Santa\'s helper is connected. A letter is sent to Claude, an AI made by Anthropic, to write the reply, then it comes straight back. The letter is not saved on our server.' : 'Santa\'s helper is not connected, so replies fall back to a standby letter.'; });
  focusGrownTarget();
}
function initExtras() {
  $('#gate-check').addEventListener('change', () => { $('#gate-msg').textContent = ''; });
  $('#gate-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (parseInt($('#gate-answer').value, 10) !== gateAnswer) { $('#gate-msg').textContent = 'Not quite. Try again.'; $('#gate-answer').select(); return; }
    if (!agreed()) {
      if (!$('#gate-check').checked) { $('#gate-msg').textContent = 'Please tick the box to agree to the Privacy policy and Terms.'; $('#gate-check').focus(); return; }
      store.set('consent', { v: CONSENT_V, at: Date.now() }); sessionAgreed = true;
    }
    openGrown.ok = true; Track.first('grown_unlocked'); renderGrown();
  });
  const saved = () => { const s = $('#g-saved'); s.textContent = 'Saved on this device.'; clearTimeout(saved._t); saved._t = setTimeout(() => { s.textContent = ''; }, 2000); };
  for (const [key, sel] of KNOW_FIELDS) {
    const n = $(sel); if (!n) continue;
    n.addEventListener('input', (e) => { knowsOf(S.nFilter === 'none' ? '' : S.nFilter)[key] = e.target.value; persistKnows(); saved(); });
  }
  for (const seg of $$('[data-setting]')) seg.addEventListener('click', (e) => { const b = e.target.closest('.seg-btn'); if (!b) return; S.settings[seg.dataset.setting] = b.dataset.val; store.set('settings', S.settings); syncSettings(); });
  $('#g-copy').addEventListener('click', async () => {
    const lines = S.letters.filter((l) => l.reply && !l.welcome && passesFilter(l, 'gFilter')).flatMap((l) => (l.reply.wishes || []).map((w) => `${w} (${whoOf(l) || 'unsigned'})`));
    Track.ev('wishlist_copied');
    try { await navigator.clipboard.writeText(lines.join('\n')); toast('Wish list copied.'); } catch (e) { modal({ title: 'Wish list', body: el('pre', { text: lines.join('\n'), style: 'white-space:pre-wrap;font:inherit;margin:0' }) }); }
  });
  $('#grown-back').addEventListener('click', () => show('home'));
  $('#btn-cert-save').addEventListener('click', () => offerPicture($('#cert'), 'nice-list-certificate.png', 'Nice List certificate'));
  $('#btn-list-back').addEventListener('click', () => { if (listLetter) openReply(listLetter, {}); else show('home'); });
  const moreGo = $('#btn-more'); if (moreGo) moreGo.addEventListener('click', openGrownMore);
  const hintGo = $('#quill-hint-go'), hintHide = $('#quill-hint-hide');
  if (hintGo) hintGo.addEventListener('click', openGrownDonate);
  if (hintHide) hintHide.addEventListener('click', () => { hideQuillHint(); markQuillHint(); });
}

/* ----- anonymous click counts for links and buttons that have no handler of their own ----- */
function initTrackClicks() {
  const donate = (to, amt) => {
    const p = { to };
    if (amt) p.amt = +amt;
    Track.ev('donate_click', p);
  };
  for (const [id, to] of [['cocoa-stripe', 'stripe'], ['cocoa-venmo', 'venmo']]) {
    const a = $('#' + id); if (!a) continue;
    a.addEventListener('click', () => donate(to));
    a.addEventListener('auxclick', () => donate(to));
  }
  for (const a of $$('.cocoa-amt')) {
    const go = () => donate('stripe', a.dataset.amt);
    a.addEventListener('click', go);
    a.addEventListener('auxclick', go);
  }
  const sh = $('#btn-share'); if (!sh) return;
  sh.addEventListener('click', async () => {
    const link = 'https://northpolequill.com/?src=share', msg = $('#share-msg');
    const native = typeof navigator.share === 'function';
    Track.ev('share_click', { how: native ? 'native' : 'copy' });
    if (native) { try { await navigator.share({ title: 'North Pole Quill', text: 'Write a letter to Santa and watch his quill write back. Free, no ads, no sign-up.', url: link }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(link); msg.textContent = 'Link copied.'; }
    catch (e) { msg.textContent = 'Copy this link: northpolequill.com'; }
    setTimeout(() => { msg.textContent = ''; }, 3000);
  });
}

/* ---------- boot (keeps an unsent draft across a republish) ---------- */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const host = location.hostname;
  if (location.protocol !== 'https:' && host !== 'localhost' && host !== '127.0.0.1') return;
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
function boot(state) { initApp(); registerSW(); if (state && typeof state.draft === 'string' && state.draft.length > 14) $('#letter-text').value = state.draft; }
try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ draft: $('#letter-text').value })); } catch (e) {}
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot); else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
