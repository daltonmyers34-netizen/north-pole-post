/* ---------- Advent calendar of elf jokes, and the reindeer stamp album ---------- */
const JOKES = [
  ['What do snowmen eat for breakfast?', 'Frosted flakes!', 'snowman'],
  ['What do you call an elf who sings?', 'A wrapper!', 'gift'],
  ['Why did Rudolph get a bad report card?', 'He went down in history!', 'reindeer'],
  ['What do you get when you cross a snowman and a dog?', 'Frostbite!', 'snowman'],
  ['What is a reindeer\'s favorite game?', 'Truth or deer!', 'reindeer'],
  ['Where do snowmen keep their money?', 'In a snow bank!', 'snowman'],
  ['What do elves learn at school?', 'The elf-abet!', 'star'],
  ['Why is it so cold at Christmas?', 'Because it is Decembrrr!', 'tree'],
  ['What kind of photos do elves take?', 'Elfies!', 'star'],
  ['What do you call a snowman in July?', 'A puddle!', 'snowman'],
  ['Which reindeer has the worst manners?', 'Rude-olph!', 'reindeer'],
  ['What do gingerbread men put on their beds?', 'Cookie sheets!', 'heart'],
  ['How does a snowman get around?', 'He rides an icicle!', 'snowman'],
  ['What falls at the North Pole but never gets hurt?', 'Snow!', 'star'],
  ['Why does Santa have three gardens?', 'So he can hoe, hoe, hoe!', 'tree'],
  ['What do reindeer hang on their trees?', 'Horn-aments!', 'reindeer'],
  ['What goes ho ho whoosh, ho ho whoosh?', 'Santa stuck in a revolving door!', 'gift'],
  ['What do you call a cat on the beach at Christmas?', 'Sandy Claws!', 'heart'],
  ['Why did the Christmas tree go to the barber?', 'It needed a trim!', 'tree'],
  ['What do snowmen call their kids?', 'Chill-dren!', 'snowman'],
  ['What is red and white and falls down chimneys?', 'Santa Klutz!', 'gift'],
  ['How do sheep say Merry Christmas?', 'Fleece Navidad!', 'heart'],
  ['What do you get if you eat the decorations?', 'Tinsel-itis!', 'tree'],
  ['Who says oh, oh, oh?', 'Santa walking backwards!', 'star'],
];
const DOOR_COLORS = ['#8f1f18', '#1d5a45', '#14285a', '#7a5410'];
let jokeScribe = null, jokeDoc = null, jokeN = 0;
S.doors = store.get('doors', []);

function doorOpenable(n, now = new Date()) {
  if (S.settings.doors === 'all') return true;
  if (now.getMonth() === 11) return now.getDate() >= n;
  return n === 1; // one sneak-peek door the rest of the year
}
function openAdvent() {
  Track.ev('advent_opened');
  show('advent');
  const now = new Date(), dec = now.getMonth() === 11;
  $('#advent-sub').textContent = dec ? 'A new door opens every day until Christmas Eve. Behind each one is a joke from the workshop.' : 'A new door opens every day in December. Door 1 is open early so you can peek.';
  const ol = $('#doors'); ol.textContent = '';
  for (let n = 1; n <= 24; n++) {
    const can = doorOpenable(n, now), opened = S.doors.includes(n);
    const b = el('button', { class: 'door' + (opened ? ' opened' : can ? ' ready' : ' locked'), type: 'button', style: `--c:${DOOR_COLORS[(n * 7) % 4]}`, 'aria-label': `Door ${n}` + (opened ? ', opened' : can ? ', ready to open' : `, opens December ${n}`) }, [el('span', { class: 'door-n', text: n }), el('span', { class: 'door-s', text: opened ? 'opened' : can ? 'open me' : 'Dec ' + n })]);
    b.addEventListener('click', () => { if (!doorOpenable(n)) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); Sound.poof(); toast(`Door ${n} opens on December ${n}.`); return; } tellJoke(n, b); });
    ol.append(el('li', null, b));
  }
  $('#jokecard').hidden = true;
}
function tellJoke(n, btn) {
  const [q, a, doodle] = JOKES[n - 1]; jokeN = n;
  if (!S.doors.includes(n)) { S.doors.push(n); store.set('doors', S.doors); }
  if (btn) { btn.className = 'door opened'; btn.querySelector('.door-s').textContent = 'opened'; const r = btn.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 16); }
  Sound.chime(n % 8); Sound.paper();
  const card = $('#jokecard'), host = $('#joke-scribe'); card.hidden = false;
  if (jokeScribe) jokeScribe.stop();
  $('#joke-title').textContent = `Door ${n}`;
  const w = host.clientWidth, size = clamp(w / 13, 28, 40);
  jokeDoc = new InkDoc(Object.assign({ width: w, seed: n * 97 }, inkPads(size * 1.25)));
  jokeDoc.text({ text: q, hand: 'print', size, color: INK }); jokeDoc.finish();
  let q0 = host.querySelector('.quill'); if (!q0) { q0 = $('#quill').cloneNode(true); q0.removeAttribute('id'); host.append(q0); }
  jokeScribe = new Scribe({ host, ink: $('#joke-ink'), quill: q0, speed: 1.5, minH: 60, always: true }); jokeScribe.rateK = size / 40;
  jokeScribe.attach(jokeDoc); jokeScribe.start();
  const tell = $('#joke-tell'); tell.hidden = false; tell.disabled = false;
  tell.onclick = () => {
    tell.hidden = true; jokeScribe.skip(); jokeScribe.instant = false;
    jokeDoc.closed = false;
    jokeDoc.text({ text: a, hand: 'script', size: size * 1.25, color: INK_RED, gap: size * 0.5 });
    jokeDoc.doodle(LOCAL_DOODLES[doodle](), { box: clamp(w * 0.3, 90, 130), gap: size * 0.3, color: INK });
    jokeDoc.finish();
    jokeScribe.onDone = () => { Sound.giggle(); const r = host.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.bottom - 60, 20, { colors: ['#c5372c', '#6fe8c4', '#f4c463', '#fff'], speed: 220 }); checkStamps(); };
    jokeScribe.resume();
  };
  setTimeout(() => card.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }), 60);
}

/* Reindeer stamps: one for every letter sent, every set of missions finished, and every six doors opened. */
const REINDEER = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen', 'Rudolph'];
const STAMP_BG = ['#3f7fd6', '#1d8a63', '#8a4fd0', '#d9813a', '#2a9d9d', '#f06aa8', '#7a4a26', '#27305a', '#c5372c'];
function stampsEarned() {
  const real = S.letters.filter((l) => l.reply && !l.welcome);
  const sets = real.filter((l) => (l.reply.missions || []).length && (l.done || []).slice(0, l.reply.missions.length).every(Boolean)).length;
  return Math.min(9, real.length + sets + Math.floor(S.doors.length / 6));
}
function stampCanvas(i, earned, px = 132) {
  const c = el('canvas', { width: px, height: Math.round(px * 1.2) }), g = c.getContext('2d'), W = c.width, H = c.height;
  g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, H);
  g.fillStyle = earned ? STAMP_BG[i] : '#cfc7b4'; g.fillRect(W * 0.09, W * 0.09, W * 0.82, H - W * 0.18 - H * 0.2);
  g.save(); g.translate(W / 2, H * 0.42); if (!earned) g.globalAlpha = 0.25;
  STAMPS.reindeer(g, W * 0.27);
  if (earned && i !== 8) { g.fillStyle = '#3a2412'; g.beginPath(); g.arc(0, W * 0.27 * 0.45, W * 0.27 * 0.2, 0, TAU); g.fill(); }
  g.restore();
  g.fillStyle = earned ? '#27305a' : '#a59c88'; g.font = `800 ${W * 0.135}px Nunito, Avenir, sans-serif`; g.textAlign = 'center'; g.fillText(earned ? REINDEER[i] : '?', W / 2, H - W * 0.1);
  return c;
}
function renderAlbum() {
  const n = stampsEarned(), box = $('#album'); box.textContent = '';
  $('#album-title').textContent = n >= 9 ? 'Reindeer stamp album: all nine collected' : `Reindeer stamp album: ${n} of 9`;
  REINDEER.forEach((name, i) => { const c = stampCanvas(i, i < n); c.setAttribute('role', 'img'); c.setAttribute('aria-label', i < n ? name + ' stamp, collected' : 'Stamp not collected yet'); box.append(el('li', { class: i < n ? 'got' : '' }, c)); });
}
function checkStamps() {
  const n = stampsEarned(), had = store.get('stampsSeen', 0);
  if (n > had) { store.set('stampsSeen', n); setTimeout(() => { toast(n >= 9 ? 'You collected Rudolph, the last reindeer stamp!' : `New reindeer stamp for your album: ${REINDEER[n - 1]}!`, 4200); Sound.sparkle(); if (n >= 9) { FX.confetti(); Sound.fanfare(); } }, 1400); }
}
