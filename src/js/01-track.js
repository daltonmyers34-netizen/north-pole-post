/* ---------- Track: anonymous, first-party usage counts ----------
   No cookies, no names, no letter text, no third-party scripts. Each event is a
   whitelisted name plus a few coarse tokens, sent to our own npp-track function with a
   random per-tab id kept in sessionStorage. The first page view in a tab also sends a
   random device id kept in localStorage, used only to count unique visitors (the server
   stores a salted hash, never the raw id). Only the referrer's hostname is sent, once,
   with the first page view. Off for Do Not Track / Global Privacy Control, for test
   harnesses, and for any browser that visited /?notrack. */
const Track = (() => {
  const url = SANTA_CONFIG.SANTA_API_URL.replace(/\/santa$/, '/npp-track');
  const host = location.hostname;
  let off = false;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('notrack')) localStorage.setItem('npp:notrack', '1');
    if (q.has('track')) localStorage.removeItem('npp:notrack');
    off = localStorage.getItem('npp:notrack') === '1';
  } catch (e) {}
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true || window.__nppCaps) off = true;
  if (host !== 'northpolequill.com' && host !== 'www.northpolequill.com') off = true;
  let sid = '';
  try { sid = sessionStorage.getItem('npp:sid') || ''; } catch (e) {}
  if (!/^[a-z0-9]{8,24}$/.test(sid)) {
    const b = new Uint8Array(8);
    try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < 8; i++) b[i] = Math.floor(Math.random() * 256); }
    sid = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    try { sessionStorage.setItem('npp:sid', sid); } catch (e) {}
  }
  let vid = '';
  try { vid = localStorage.getItem('npp:vid') || ''; } catch (e) {}
  if (!/^[a-f0-9]{32}$/.test(vid)) {
    const b = new Uint8Array(16);
    try { crypto.getRandomValues(b); } catch (e) { for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
    vid = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem('npp:vid', vid); } catch (e) {}
  }
  const once = new Set();
  const token = (v) => { const s = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24); return s || null; };
  function send(n, p, r) {
    if (off) return;
    try {
      const body = { n, s: sid };
      if (r) body.r = r;
      if (p) body.p = p;
      if (n === 'page_view' && vid) body.v = vid;
      fetch(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' }, keepalive: true, credentials: 'omit', mode: 'cors' }).catch(() => {});
    } catch (e) {}
  }
  function ev(n, p) { send(n, p); }
  /* One event per key until reset() (a new letter) or the tab closes. */
  function first(n, p) { if (once.has(n)) return; once.add(n); send(n, p); }
  function reset() { for (const k of ['letter_started', 'picture_drawn', 'photo_chosen']) once.delete(k); }
  function pageView() {
    let seen = false; try { seen = sessionStorage.getItem('npp:pv') === '1'; sessionStorage.setItem('npp:pv', '1'); } catch (e) {}
    if (seen) return;
    let ref = '';
    try { const h = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, ''); if (h && h !== host) ref = h; } catch (e) {}
    const q = new URLSearchParams(location.search);
    let src = token(q.get('src') || q.get('utm_source') || q.get('ref'));
    if (!src && q.has('fbclid')) src = 'facebook';
    if (!src && q.has('ttclid')) src = 'tiktok';
    if (!src && q.has('gclid')) src = 'google_ads';
    send('page_view', src ? { src } : null, ref);
  }
  return { ev, first, reset, pageView, token };
})();
