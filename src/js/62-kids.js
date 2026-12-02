/* ---------- Kids: optional names for families with more than one child ----------
   A grown-up can save first names under For grown-ups. With none saved nothing here shows up and the
   letter flow is exactly the plain one. Names and the letter-to-kid links live in this browser only
   (localStorage: npp:kids and a kidId on each letter). Nothing about them is sent to our server; the
   chosen name goes into the letter the same way a typed "From" name always has. */
const KID_COLORS = ['#e2574a', '#2f8f6b', '#d79d2e', '#4f7bd8', '#a35bc4', '#e07b39', '#2a9db0', '#c9467e'];
function kidById(id) { return id ? S.kids.find((k) => k.id === id) || null : null; }
function saveKids() { store.set('kids', S.kids); }
function currentKid() { return kidById(S.kidId); }
/* The name to show for a letter: the saved kid's current name, else what the reply or the typed name said. */
function whoOf(l) { const k = kidById(l && l.kidId); return (k ? k.name : ((l.reply && l.reply.name) || l.from || '')).trim(); }
function sameWriter(l, kidId) { return (l.kidId || '') === (kidId || ''); }
function kidColor(k) { return KID_COLORS[Math.max(0, S.kids.indexOf(k)) % KID_COLORS.length]; }
function kidLetterCount(k) { return S.letters.filter((l) => l.reply && !l.welcome && l.kidId === k.id).length; }

/* ----- the writing desk: who is signing this letter ----- */
function syncWriter() {
  if (S.kidId && !kidById(S.kidId)) S.kidId = null;
  const k = currentKid(), inp = $('#kid-name'), ch = $('#writer-change');
  inp.readOnly = !!k;
  inp.value = k ? k.name : S.name;
  inp.setAttribute('aria-label', k ? `Writing as ${k.name}` : 'Your first name');
  ch.hidden = !S.kids.length;
  ch.textContent = k ? 'Not you? Change' : 'Pick a name';
}
function openWho() {
  const ul = $('#who-kids'); ul.textContent = '';
  for (const k of S.kids) {
    const b = el('button', { class: 'who-kid', type: 'button', 'data-kid': k.id }, [
      el('i', { class: 'who-av', 'aria-hidden': 'true', style: `--c:${kidColor(k)}`, text: Array.from(k.name)[0].toUpperCase() }),
      el('span', { class: 'who-nm', text: k.name }),
    ]);
    b.addEventListener('click', () => chooseWriter(k.id));
    ul.append(el('li', null, b));
  }
  show('who');
}
function chooseWriter(id) {
  S.kidId = id && kidById(id) ? id : null;
  S.mFilter = S.kidId || 'all';
  Sound.pop();
  show.whoDone = true; show('write');
}

/* ----- filters shared by the mailbox and the grown-ups lists ----- */
function activeFilter(key) { const f = S[key]; if (f !== 'all' && f !== 'none' && !kidById(f)) S[key] = 'all'; return S[key]; }
function passesFilter(l, key) { const f = activeFilter(key); return f === 'all' || (f === 'none' ? !kidById(l.kidId) : l.kidId === f); }
function renderKidFilter(box, key, rerender) {
  box.textContent = ''; box.hidden = !S.kids.length; if (!S.kids.length) return;
  const f = activeFilter(key);
  const opts = [['all', 'Everyone']].concat(S.kids.map((k) => [k.id, k.name]));
  if (f === 'none' || S.letters.some((l) => l.reply && !l.welcome && !kidById(l.kidId))) opts.push(['none', 'No name']);
  for (const [v, label] of opts) box.append(el('button', { class: 'chip', type: 'button', text: label, 'aria-pressed': f === v ? 'true' : 'false', onclick: () => { S[key] = v; rerender(); } }));
}

/* ----- For grown-ups: add, rename, remove ----- */
function kidsMsg(t) { const m = $('#g-kids-msg'); if (!m) return; m.textContent = t; clearTimeout(kidsMsg._t); kidsMsg._t = setTimeout(() => { m.textContent = ''; }, 4000); }
function renderKidList() {
  const ul = $('#g-kidlist'); ul.textContent = '';
  if (!S.kids.length) ul.append(el('li', { class: 'empty', text: 'No kids saved. Letters work fine without any.' }));
  for (const k of S.kids) {
    const n = kidLetterCount(k);
    ul.append(el('li', null, [
      el('i', { class: 'who-av small', 'aria-hidden': 'true', style: `--c:${kidColor(k)}`, text: Array.from(k.name)[0].toUpperCase() }),
      el('span', { class: 'kl-name' }, [el('b', { text: k.name }), el('small', { text: n === 1 ? '1 letter' : `${n} letters` })]),
      el('span', { class: 'kl-actions' }, [
        el('button', { class: 'linkbtn', type: 'button', text: 'Rename', 'aria-label': `Rename ${k.name}`, onclick: () => renameKid(k) }),
        el('button', { class: 'linkbtn', type: 'button', text: 'Remove', 'aria-label': `Remove ${k.name}`, onclick: () => removeKid(k) }),
      ]),
    ]));
  }
}
function addKid(raw) {
  const name = cleanKidName(raw);
  if (!name) { kidsMsg('Type a first name first.'); return false; }
  if (S.kids.length >= KIDS_MAX) { kidsMsg(`That is the most kids we can keep (${KIDS_MAX}).`); return false; }
  if (S.kids.some((k) => k.name.toLowerCase() === name.toLowerCase())) { kidsMsg(`${name} is already saved.`); return false; }
  const k = { id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), name };
  S.kids.push(k); saveKids();
  // earlier letters signed with this same name join this child's mailbox
  let adopted = 0;
  for (const l of S.letters) if (!l.welcome && !kidById(l.kidId) && (l.from || '').trim().toLowerCase() === name.toLowerCase()) { l.kidId = k.id; adopted++; }
  if (adopted) saveLetters();
  kidsMsg(adopted ? `Saved ${name}. ${adopted} earlier ${adopted === 1 ? 'letter' : 'letters'} signed ${name} moved to ${name}'s mailbox.` : `Saved ${name} on this device.`);
  return true;
}
async function renameKid(k) {
  const inp = el('input', { type: 'text', id: 'kid-rename', maxlength: 24, value: k.name, autocomplete: 'off', autocapitalize: 'words' });
  const ok = await modal({ title: `Rename ${k.name}`, body: el('div', { class: 'kid-rename' }, [el('label', { for: 'kid-rename', class: 'sr-only', text: 'New name' }), inp]), actions: [{ label: 'Cancel', value: false }, { label: 'Save', value: true, primary: true }] });
  if (!ok) return;
  const name = cleanKidName(inp.value);
  if (!name || name === k.name) return;
  if (S.kids.some((x) => x !== k && x.name.toLowerCase() === name.toLowerCase())) { kidsMsg(`${name} is already saved.`); return; }
  k.name = name; saveKids();
  for (const l of S.letters) if (l.kidId === k.id) { l.from = name; if (l.reply) l.reply.name = name; }
  saveLetters(); renderGrown(); kidsMsg(`Renamed to ${name}.`);
}
async function removeKid(k) {
  const n = kidLetterCount(k);
  const choice = await modal({
    title: `Remove ${k.name}?`,
    body: n ? `${k.name} has ${n === 1 ? '1 letter' : n + ' letters'} on this device. You can keep them (they stay under "No name") or delete them too.` : `${k.name} will be taken off the list.`,
    actions: [{ label: 'Cancel', value: null }].concat(n ? [{ label: `Remove and keep letters`, value: 'keep' }, { label: 'Remove and delete letters', value: 'delete', primary: true }] : [{ label: 'Remove', value: 'keep', primary: true }]),
  });
  if (choice !== 'keep' && choice !== 'delete') return;
  if (choice === 'delete') S.letters = S.letters.filter((l) => l.kidId !== k.id);
  else for (const l of S.letters) if (l.kidId === k.id) delete l.kidId;
  S.kids = S.kids.filter((x) => x !== k); saveKids(); saveLetters();
  if (S.kidId === k.id) S.kidId = null;
  if (S.mFilter === k.id) S.mFilter = 'all';
  updateMailBadge(); renderGrown(); kidsMsg(`${k.name} removed.`);
}
function moveLetterTo(l, id) {
  const k = kidById(id);
  if (k) { l.kidId = k.id; l.from = k.name; if (l.reply) l.reply.name = k.name; } else delete l.kidId;
  saveLetters(); renderGrown();
}
function kidPicker(l) {
  const sel = el('select', { class: 'kidsel', 'aria-label': 'Whose letter is this?' }, [el('option', { value: '', text: 'No name' })].concat(S.kids.map((k) => el('option', { value: k.id, text: k.name }))));
  sel.value = kidById(l.kidId) ? l.kidId : '';
  sel.addEventListener('change', () => moveLetterTo(l, sel.value));
  return el('label', { class: 'kidsel-wrap' }, [el('span', { text: 'Whose: ' }), sel]);
}

function initKids() {
  $('#who-skip').addEventListener('click', () => chooseWriter(null));
  $('#who-back').addEventListener('click', () => show('home'));
  $('#writer-change').addEventListener('click', openWho);
  const form = $('#kid-add');
  form.addEventListener('submit', (e) => { e.preventDefault(); const inp = $('#kid-new'); if (addKid(inp.value)) { inp.value = ''; renderGrown(); } inp.focus(); });
}
