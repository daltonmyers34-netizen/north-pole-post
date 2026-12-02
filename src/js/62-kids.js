/* ---------- Kids: optional names for families with more than one child ----------
   A grown-up can save first names under For grown-ups. With none saved nothing here shows up and the
   letter flow is exactly the plain one. Names and the letter-to-kid links live in this browser only
   (localStorage: npp:kids, npp:knows, and a kidId on each letter). Nothing about them is sent to our server; the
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

/* Per-kid or shared ("No name") notes. A letter tied to a kid uses only that kid's notes. */
function knowsOf(kidId) {
  const k = kidById(kidId);
  if (!k) return S.shared;
  if (!k.notes) k.notes = emptyKnows();
  return k.notes;
}
function santaKnows(letter) {
  const n = knowsOf(letter && letter.kidId);
  return { notes: formatKnows(n), avoid: (n.avoid || '').trim() };
}
function saveSharedKnows() {
  S.shared = cleanKnows(S.shared);
  store.set('knows', S.shared);
  store.set('notes', formatKnows(S.shared));
  store.set('avoid', S.shared.avoid);
}
function persistKnows() {
  if (S.nFilter && S.nFilter !== 'none' && kidById(S.nFilter)) saveKids();
  else saveSharedKnows();
  updateCopyShared();
}
function mergeKnows(into, from, label) {
  for (const key of KNOW_KEYS) {
    const bit = (from[key] || '').trim();
    if (!bit) continue;
    const line = label ? (label + ': ' + bit) : bit;
    const cur = (into[key] || '').trim();
    into[key] = (cur ? cur + '\n' + line : line).slice(0, KNOW_LIM[key]);
  }
}
const KNOW_FIELDS = [
  ['interests', '#g-interests'], ['family', '#g-family'], ['wins', '#g-wins'],
  ['wishes', '#g-knows-wishes'], ['extra', '#g-extra'], ['avoid', '#g-avoid'],
];
function syncKnowsForm() {
  if (S.nFilter !== 'none' && !kidById(S.nFilter)) S.nFilter = 'none';
  const k = kidById(S.nFilter), n = k ? knowsOf(k.id) : S.shared;
  for (const [key, sel] of KNOW_FIELDS) { const eln = $(sel); if (eln) eln.value = n[key] || ''; }
  const who = $('#g-notes-who'), lead = $('#knows-lead'), forEl = $('#knows-for'), copy = $('#g-copy-shared');
  if (who) {
    who.textContent = ''; who.hidden = !S.kids.length;
    if (S.kids.length) {
      const opts = [['none', 'No name']].concat(S.kids.map((x) => [x.id, x.name]));
      for (const [v, label] of opts) who.append(el('button', { class: 'chip', type: 'button', text: label, 'aria-pressed': (k ? k.id : 'none') === v ? 'true' : 'false', onclick: () => { S.nFilter = v; syncKnowsForm(); } }));
    }
  }
  if (lead) lead.textContent = S.kids.length
    ? (k ? 'Santa will use only ' + k.name + "'s notes when " + k.name + ' writes.' : 'These notes are used when someone writes without picking a child, and when no child is chosen.')
    : 'Santa will slip one or two of these into his reply as things he simply knows. Fill in whatever helps. You can leave any field blank.';
  if (forEl) {
    forEl.hidden = !S.kids.length;
    forEl.textContent = k ? ('Notes for ' + k.name) : 'Shared notes (no name)';
  }
  updateCopyShared();
}
function updateCopyShared() {
  const copy = $('#g-copy-shared'), k = kidById(S.nFilter);
  if (!copy) return;
  const show = !!(k && knowsHasContent(S.shared) && !knowsHasContent(knowsOf(k.id)));
  copy.hidden = !show;
  copy.textContent = k ? ('Copy the shared notes to ' + k.name) : 'Copy the shared notes here';
}
function showKnowsFor(id) {
  S.nFilter = kidById(id) ? id : 'none';
  syncKnowsForm();
  const n = $('#g-knows');
  if (n) setTimeout(() => n.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' }), 40);
}
function copySharedTo(k) {
  if (!k) return;
  k.notes = cleanKnows(S.shared);
  saveKids();
  if (S.nFilter === k.id) syncKnowsForm();
  kidsMsg('Copied the shared notes to ' + k.name + '. You can edit ' + k.name + "'s copy from here.");
}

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
        el('button', { class: 'linkbtn', type: 'button', text: 'Notes', 'aria-label': `Edit notes for ${k.name}`, onclick: () => showKnowsFor(k.id) }),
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
  const k = { id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), name, notes: emptyKnows() };
  S.kids.push(k); saveKids();
  // earlier letters signed with this same name join this child's mailbox
  let adopted = 0;
  for (const l of S.letters) if (!l.welcome && !kidById(l.kidId) && (l.from || '').trim().toLowerCase() === name.toLowerCase()) { l.kidId = k.id; adopted++; }
  if (adopted) saveLetters();
  S.nFilter = k.id;
  const copiedHint = knowsHasContent(S.shared) ? ` You can copy the shared notes to ${name} under What Santa knows.` : ` You can add notes for ${name} under What Santa knows.`;
  kidsMsg((adopted ? `Saved ${name}. ${adopted} earlier ${adopted === 1 ? 'letter' : 'letters'} signed ${name} moved to ${name}'s mailbox.` : `Saved ${name} on this device.`) + copiedHint);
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
  const n = kidLetterCount(k), hasNotes = knowsHasContent(knowsOf(k.id));
  const bits = [];
  if (n) bits.push(n === 1 ? '1 letter' : n + ' letters');
  if (hasNotes) bits.push('notes for Santa');
  const what = bits.join(' and ');
  const keepLabel = n && hasNotes ? 'Remove and keep letters and notes' : n ? 'Remove and keep letters' : hasNotes ? 'Remove and keep notes' : 'Remove';
  const delLabel = n && hasNotes ? 'Remove and delete letters and notes' : n ? 'Remove and delete letters' : hasNotes ? 'Remove and delete notes' : 'Remove';
  const body = what
    ? `${k.name} has ${what} on this device. You can keep them (letters and notes move under "No name") or delete them too.`
    : `${k.name} will be taken off the list.`;
  const choice = await modal({
    title: `Remove ${k.name}?`,
    body,
    actions: [{ label: 'Cancel', value: null }].concat(what
      ? [{ label: keepLabel, value: 'keep' }, { label: delLabel, value: 'delete', primary: true }]
      : [{ label: 'Remove', value: 'keep', primary: true }]),
  });
  if (choice !== 'keep' && choice !== 'delete') return;
  if (choice === 'delete') S.letters = S.letters.filter((l) => l.kidId !== k.id);
  else {
    for (const l of S.letters) if (l.kidId === k.id) delete l.kidId;
    if (hasNotes) { mergeKnows(S.shared, k.notes, k.name); saveSharedKnows(); }
  }
  S.kids = S.kids.filter((x) => x !== k); saveKids(); saveLetters();
  if (S.kidId === k.id) S.kidId = null;
  if (S.mFilter === k.id) S.mFilter = 'all';
  if (S.gFilter === k.id) S.gFilter = 'all';
  if (S.nFilter === k.id) S.nFilter = 'none';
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
  const copy = $('#g-copy-shared');
  if (copy) copy.addEventListener('click', () => { const k = kidById(S.nFilter); if (k) copySharedTo(k); });
}
