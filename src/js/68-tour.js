/* ----- grown-up tour: an offer after the grown-ups-first card, then a spotlight walk-through ----- */
const TOUR_V = 1;
const TOUR_ART = {
  reply: '<svg viewBox="0 0 300 120" role="presentation"><g fill="none" stroke-linecap="round" stroke-linejoin="round">'
    + '<rect x="8" y="30" width="70" height="52" rx="4" fill="#fffaf0" stroke="#8f1f18" stroke-width="2"/><path d="M8 34l35 26 35-26" stroke="#8f1f18" stroke-width="2"/>'
    + '<path d="M86 56h22m-6-6 6 6-6 6" stroke="#1d5a45" stroke-width="2.5"/>'
    + '<rect x="116" y="14" width="74" height="92" rx="3" fill="#fffaf0" stroke="#d9c08e" stroke-width="2"/>'
    + '<path d="M126 34c10-4 18 3 28-1s14 2 24-1M126 50c12-3 20 3 30-1s12 2 20 0M126 66c9-3 16 2 24-1" stroke="#15392b" stroke-width="2"/>'
    + '<path d="M168 70l26-38c6-8 14-6 10 4l-30 40z" fill="#f7ecd4" stroke="#8f1f18" stroke-width="1.8"/><path d="M168 70l-4 10" stroke="#3b2a1a" stroke-width="2"/>'
    + '<path d="M198 56h22m-6-6 6 6-6 6" stroke="#1d5a45" stroke-width="2.5"/>'
    + '<rect x="228" y="18" width="64" height="84" fill="#fffaf0" stroke="#c5372c" stroke-width="5" stroke-dasharray="7 5"/>'
    + '<path d="M238 40h40M238 52h34M238 64h38" stroke="#15392b" stroke-width="2"/><circle cx="272" cy="86" r="10" stroke="#27305a" stroke-width="2"/>'
    + '</g></svg>',
};

function tourSteps() {
  const dictation = !$('#btn-dictate').hidden;
  return [
    { view: 'home', target: '#cta-write', title: 'Every letter starts here',
      body: 'Tap Write to Santa to open the writing desk. There is also a welcome letter from Santa already waiting in the mailbox.' },
    { view: 'write', target: '#v-write .write-head', title: 'The writing desk',
      body: `Pick Type, Write and draw (a finger or stylus works), or Photo of a letter written on paper.${dictation ? ' The microphone button lets a child speak the letter instead of typing it.' : ''} Under "Who writes back?", choose Santa or one of his elves. Add a first name only, then tap Seal it and send.` },
    { view: 'home', art: 'reply', title: 'Santa writes back, live',
      body: 'The letter flies north, Santa reads every word, and his quill handwrites the reply stroke by stroke while your child watches. Read it to me reads it aloud. Then Save a keepsake downloads the letter as a picture with an airmail border and a North Pole postmark, ready to print. Every reply stays in the Mailbox.' },
    { view: 'home', target: '#btn-advent', title: "The elves' Advent calendar",
      body: 'A new door opens every day until Christmas Eve, and behind each one is a workshop joke that the quill writes out. Opening doors also earns reindeer stamps. In For grown-ups you can unlock every door at once.' },
    { view: 'home', target: '#snowglobe', title: 'Shake the snow globe',
      body: 'Tap it to make it snow. Keep shaking, and it tells a secret or two. The reindeer hide a few more surprises around the page, so let your child explore.' },
    { view: 'home', target: '#countdown', title: 'Sleeps until Christmas',
      body: 'This clock counts the sleeps left until Christmas and updates by itself. It is a favorite at bedtime.' },
    { view: 'home', target: '#btn-grown', title: 'For grown-ups',
      body: 'Behind a quick grown-up question: private notes for each child that Santa can simply "know", things he should not promise, a wish list keeper, every letter with any heads-up notes, and settings for reply length, handwriting, pace, read-aloud, calendar doors, and sounds, plus a way to buy the elves some cocoa if you like. You can replay this tour there.' },
    { view: 'home', target: '#link-privacy', title: 'Privacy in one line',
      body: 'Only the letter, and any drawing or photo, goes to the AI to write the reply. Nothing is kept on our servers, and letters stay on this device.' },
  ];
}

const Tour = { steps: [], i: 0, open: false, raf: 0, ret: null };
function tourIsOpen() { return Tour.open || !$('#tour-offer').hidden || !$('#cocoa-thanks').hidden; }
function tourSeen() { const t = store.get('tour', null); return !!(t && t.v === TOUR_V); }
function tourMark(state) { store.set('tour', { v: TOUR_V, state, at: Date.now() }); }
function setAppInert(on) {
  const app = $('#app');
  if (on) { app.setAttribute('inert', ''); app.setAttribute('aria-hidden', 'true'); }
  else if (!welcomeIsOpen()) { app.removeAttribute('inert'); app.removeAttribute('aria-hidden'); }
}

function offerTour() {
  if (tourSeen()) return;
  Tour.ret = document.activeElement;
  $('#tour-offer').hidden = false; setAppInert(true);
  try { $('#to-title').focus({ preventScroll: true }); } catch (e) {}
}
function closeOffer() { $('#tour-offer').hidden = true; if (!Tour.open) setAppInert(false); }

function startTour() {
  Track.ev('tour_started');
  closeOffer();
  if (view !== 'home') show('home');
  Tour.steps = tourSteps(); Tour.i = 0; Tour.open = true;
  $('#tour').hidden = false; document.body.classList.add('tour-open'); setAppInert(true);
  const dots = $('#tour-dots'); dots.textContent = '';
  Tour.steps.forEach(() => dots.append(el('i')));
  goTour(0);
}
function endTour(state) {
  if (!Tour.open) return;
  Tour.open = false; tourMark(state);
  $('#tour').hidden = true; document.body.classList.remove('tour-open');
  cancelAnimationFrame(Tour.raf);
  if (view !== 'home') show('home');
  setAppInert(false);
  window.scrollTo(0, 0);
  if (state === 'done') toast('Tour finished. Happy writing!');
  const back = $('#cta-write'); if (back) try { back.focus({ preventScroll: true }); } catch (e) {}
}

async function goTour(i) {
  const steps = Tour.steps;
  if (i < 0) return;
  if (i >= steps.length) { endTour('done'); return; }
  Tour.i = i;
  const st = steps[i];
  const quick = reduceMotion();
  if (view !== st.view) { show(st.view); await sleep(quick ? 30 : 380); if (!Tour.open || Tour.i !== i) return; }
  const t = st.target ? $(st.target) : null;
  const usable = t && t.getClientRects().length && !t.closest('[hidden]');
  if (usable) { t.scrollIntoView({ block: 'center', inline: 'nearest', behavior: quick ? 'auto' : 'smooth' }); }
  else window.scrollTo({ top: 0, behavior: 'auto' });
  $('#tour-title').textContent = st.title;
  $('#tour-body').textContent = st.body;
  $('#tour-count').textContent = `Stop ${i + 1} of ${steps.length}`;
  const art = $('#tour-art');
  if (st.art) { art.innerHTML = TOUR_ART[st.art]; art.hidden = false; } else { art.textContent = ''; art.hidden = true; }
  $$('#tour-dots i').forEach((d, k) => { d.className = k === i ? 'on' : k < i ? 'past' : ''; });
  $('#tour-back').disabled = i === 0;
  $('#tour-next').textContent = i === steps.length - 1 ? 'Finish' : 'Next';
  Tour.target = usable ? t : null;
  setTourAnim(!quick);
  placeTour();
  await sleep(quick ? 120 : 420); if (!Tour.open || Tour.i !== i) return;
  placeTour();
  await sleep(quick ? 0 : 360); if (Tour.open && Tour.i === i) setTourAnim(false);
  try { $('#tour-title').focus({ preventScroll: true }); } catch (e) {}
}

function placeTour() {
  if (!Tour.open) return;
  const hole = $('#tour-hole'), card = $('#tour-card');
  const vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 12, pad = 8;
  const cw = card.offsetWidth, ch = card.offsetHeight;
  const t = Tour.target;
  if (!t) {
    hole.classList.add('none');
    card.style.left = Math.max(m, (vw - cw) / 2) + 'px';
    card.style.top = Math.max(m, (vh - ch) / 2) + 'px';
    return;
  }
  hole.classList.remove('none');
  const r = t.getBoundingClientRect();
  const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
  const w = Math.min(vw - 8, r.right + pad) - x, h = Math.min(vh - 8, r.bottom + pad) - y;
  Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
  const below = vh - (y + h) - m, above = y - m, right = vw - (x + w) - m, leftRoom = x - m;
  let top, left = r.left + r.width / 2 - cw / 2;
  if (below >= ch + 10) top = y + h + 12;
  else if (above >= ch + 10) top = y - ch - 12;
  else if (right >= cw + 12) { left = x + w + 12; top = r.top + r.height / 2 - ch / 2; }
  else if (leftRoom >= cw + 12) { left = x - cw - 12; top = r.top + r.height / 2 - ch / 2; }
  else {
    // No clear side: scroll the page so the target sits at one edge and the memo fits beside it.
    const up = y - 16, down = (y + h) - (vh - 16);
    if (below + up >= ch + 10 && Math.abs(up) > 2) { window.scrollBy(0, up); return; }
    if (above - down >= ch + 10 && Math.abs(down) > 2) { window.scrollBy(0, down); return; }
    top = below >= above ? vh - ch - m : m;
  }
  top = Math.min(Math.max(m, top), Math.max(m, vh - ch - m));
  left = Math.min(Math.max(m, left), Math.max(m, vw - cw - m));
  card.style.left = left + 'px'; card.style.top = top + 'px';
}
function setTourAnim(on) { $('#tour-hole').classList.toggle('anim', on); $('#tour-card').classList.toggle('anim', on); }
function queuePlace() { if (!Tour.open) return; setTourAnim(false); clearTimeout(Tour.late); Tour.late = setTimeout(placeTour, 320); cancelAnimationFrame(Tour.raf); Tour.raf = requestAnimationFrame(placeTour); }

function initTour() {
  $('#to-go').addEventListener('click', startTour);
  $('#to-later').addEventListener('click', () => { tourMark('later'); closeOffer(); toast('No problem. The tour is under For grown-ups.'); });
  $('#tour-next').addEventListener('click', () => goTour(Tour.i + 1));
  $('#tour-back').addEventListener('click', () => goTour(Tour.i - 1));
  $('#tour-skip').addEventListener('click', () => endTour('skipped'));
  $('#g-tour').addEventListener('click', () => { show('home'); startTour(); });
  // Taps on the dimmed page do nothing and keep focus in the memo.
  $('#tour-block').addEventListener('pointerdown', (e) => e.preventDefault());
  $('#tour-block').addEventListener('click', () => { try { $('#tour-title').focus({ preventScroll: true }); } catch (e) {} });
  window.addEventListener('resize', queuePlace);
  // Layout can shift after a resize (hero relayout, fonts). Re-check the target while the tour is open.
  setInterval(() => {
    if (!Tour.open || !Tour.target || $('#tour-hole').classList.contains('anim')) return;
    const r = Tour.target.getBoundingClientRect(), h = $('#tour-hole').getBoundingClientRect();
    if (Math.abs(r.top - 8 - h.top) > 2 || Math.abs(r.left - 8 - h.left) > 2) placeTour();
  }, 250);
  window.addEventListener('scroll', queuePlace, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', queuePlace);
  // Keys: Escape closes, arrows move. Captured first so nothing behind the tour reacts.
  document.addEventListener('keydown', (e) => {
    if (!$('#tour-offer').hidden) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); tourMark('later'); closeOffer(); }
      else if (e.key === 'Tab') trapFocus(e, $('#tour-offer'));
      return;
    }
    if (!Tour.open) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endTour('skipped'); }
    else if (e.key === 'ArrowRight' && !/^(BUTTON)$/.test(document.activeElement.tagName || '')) { e.preventDefault(); goTour(Tour.i + 1); }
    else if (e.key === 'ArrowLeft' && !/^(BUTTON)$/.test(document.activeElement.tagName || '')) { e.preventDefault(); goTour(Tour.i - 1); }
    else if (e.key === 'Tab') trapFocus(e, $('#tour-card'));
  }, true);
}
function trapFocus(e, box) {
  const f = $$('button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])', box).filter((n) => n.getClientRects().length);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
}

/* ----- cocoa thank-you, after Stripe sends the grown-up back with ?thanks=cocoa ----- */
let cocoaThanksPending = false;
function readCocoaThanks() {
  const q = new URLSearchParams(location.search);
  if (q.get('thanks') !== 'cocoa') return;
  cocoaThanksPending = true; Track.ev('cocoa_thanks');
  q.delete('thanks');
  const rest = q.toString();
  history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
}
// Returns true if the thank-you took the stage (so the tour offer waits until it closes).
function showCocoaThanks() {
  if (!cocoaThanksPending || welcomeIsOpen()) return false;
  cocoaThanksPending = false;
  Tour.ret = document.activeElement;
  $('#cocoa-thanks').hidden = false; setAppInert(true);
  try { $('#ct-title').focus({ preventScroll: true }); } catch (e) {}
  return true;
}
function closeCocoaThanks() {
  if ($('#cocoa-thanks').hidden) return;
  $('#cocoa-thanks').hidden = true; setAppInert(false);
  Sound.chime(4);
  if (Tour.afterThanks) { Tour.afterThanks = false; setTimeout(offerTour, reduceMotion() ? 50 : 500); }
}
function initCocoa() {
  $('#ct-close').addEventListener('click', closeCocoaThanks);
  $('#cocoa-thanks').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeCocoaThanks(); });
  document.addEventListener('keydown', (e) => {
    if ($('#cocoa-thanks').hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCocoaThanks(); }
    else if (e.key === 'Tab') trapFocus(e, $('#cocoa-thanks'));
  }, true);
}
