'use strict';
/* Point this at the deployed santa edge function.
   SANTA_ANON_KEY is the project publishable (or legacy anon) key.
   Leave it blank if the function is deployed with verify_jwt = false
   and the gateway does not require a key. Never put a secret key here. */
const SANTA_CONFIG = {
  SANTA_API_URL: 'https://vgvasceikrpoflzaxgny.supabase.co/functions/v1/santa',
  SANTA_ANON_KEY: '',
};
const CONSENT_V = 1;

/* ---------- tiny helpers ---------- */
if (window.CanvasRenderingContext2D && !CanvasRenderingContext2D.prototype.roundRect) { // older Safari
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rr = Array.isArray(r) ? r : [r, r, r, r], [a, b, c, d] = [rr[0] || 0, rr[1] != null ? rr[1] : rr[0] || 0, rr[2] != null ? rr[2] : rr[0] || 0, rr[3] != null ? rr[3] : (rr[1] != null ? rr[1] : rr[0] || 0)];
    this.moveTo(x + a, y); this.lineTo(x + w - b, y); this.quadraticCurveTo(x + w, y, x + w, y + b); this.lineTo(x + w, y + h - c); this.quadraticCurveTo(x + w, y + h, x + w - c, y + h); this.lineTo(x + d, y + h); this.quadraticCurveTo(x, y + h, x, y + h - d); this.lineTo(x, y + a); this.quadraticCurveTo(x, y, x + a, y); this.closePath(); return this;
  };
}
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TAU = Math.PI * 2;
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  if (kids) for (const c of [].concat(kids)) if (c != null) n.append(c);
  return n;
}

/* Storage: one viewer's browser only. Everything renders fine without it. */
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('npp:' + key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('npp:' + key, JSON.stringify(value)); return true; } catch (e) { return false; }
  },
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function sleepsUntilChristmas(now = new Date()) {
  const y = now.getFullYear();
  const today = new Date(y, now.getMonth(), now.getDate());
  let xmas = new Date(y, 11, 25);
  if (today > xmas) xmas = new Date(y + 1, 11, 25);
  return Math.round((xmas - today) / 86400000);
}

const ELF_FIRST = ['Pepper', 'Tinsel', 'Nutmeg', 'Bramble', 'Juniper', 'Figgy', 'Twinkle', 'Pip', 'Clove', 'Mittens', 'Fennel', 'Holly', 'Sprocket', 'Marzipan', 'Button'];
const ELF_LAST = ['Snowbuckle', 'Gingersnap', 'Frostwhistle', 'Candlewick', 'Sugarplum', 'Icicletoes', 'Jinglepocket', 'Cocoabean', 'Starmitten', 'Peppermill'];
function elfName(seed) { const r = rng(seed); return ELF_FIRST[Math.floor(r() * ELF_FIRST.length)] + ' ' + ELF_LAST[Math.floor(r() * ELF_LAST.length)]; }

function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

/* In-page dialog (the frame has no alert/confirm). */
function modal({ title, body, actions }) {
  return new Promise((resolve) => {
    const m = $('#modal'), prev = document.activeElement;
    $('#modal-title').textContent = title || '';
    const b = $('#modal-body'); b.textContent = '';
    if (typeof body === 'string') b.append(el('p', { text: body })); else if (body) b.append(body);
    const a = $('#modal-actions'); a.textContent = '';
    const close = (v) => { m.hidden = true; document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    (actions || [{ label: 'Close', value: null }]).forEach((act, i) => {
      a.append(el('button', { class: 'btn ' + (act.primary ? 'btn-wax' : 'btn-ghost'), type: 'button', text: act.label, onclick: () => close(act.value) }));
    });
    m.onclick = (e) => { if (e.target === m) close(null); };
    document.addEventListener('keydown', onKey);
    m.hidden = false;
    const first = a.querySelector('button'); if (first) first.focus();
  });
}

/* A grown-up check: two-digit add/subtract, or one single-digit multiplication. */
function grownUpQuestion() {
  const roll = Math.random();
  if (roll < 0.4) {
    const a = 12 + Math.floor(Math.random() * 38), b = 12 + Math.floor(Math.random() * 38);
    return { q: `What is ${a} plus ${b}?`, a: a + b };
  }
  if (roll < 0.75) {
    const b = 11 + Math.floor(Math.random() * 19);
    const a = b + 12 + Math.floor(Math.random() * 40);
    return { q: `What is ${a} minus ${b}?`, a: a - b };
  }
  const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7);
  return { q: `What is ${a} times ${b}?`, a: a * b };
}
function consentOk() {
  const c = store.get('consent', null);
  return !!(c && c.v === CONSENT_V);
}

/* Capabilities. Tests may set window.__nppCaps before boot. Otherwise the page talks to SANTA_CONFIG. */
function capFail(code, message, text, why) {
  const err = new Error(message || code);
  err.code = code;
  if (text) err.text = text;
  if (why) err.why = String(why).toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24); // a coarse reason, never text
  return err;
}
// How long the browser waits for Santa's helper before giving up. The server retries and has its own limits.
const CLIENT_START_MS = 45000; // until the helper starts answering
const CLIENT_IDLE_MS = 40000; // silence in the middle of an answer
function sampleKind(prompt) {
  const p = String(prompt || '');
  if (/pen doodle/.test(p)) return 'doodle';
  if (/short P\.P\.S\./.test(p)) return 'pps';
  return 'letter';
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => { const s = String(r.result || ''), i = s.indexOf(','); resolve(i >= 0 ? s.slice(i + 1) : s); };
    r.onerror = () => reject(capFail('image_rejected'));
    r.readAsDataURL(blob);
  });
}
function makeSample() {
  const url = SANTA_CONFIG.SANTA_API_URL;
  if (!url) return null;
  async function sample(prompt, opts = {}) {
    const images = [];
    if (opts.images && opts.images.length) {
      for (const blob of opts.images) images.push(await blobToBase64(blob));
    }
    const headers = { 'Content-Type': 'application/json', Accept: 'text/event-stream' };
    const key = SANTA_CONFIG.SANTA_ANON_KEY;
    if (key) {
      headers.apikey = key;
      // Legacy anon keys are JWTs. New publishable keys are not, and must not be sent as Bearer.
      if (key.split('.').length === 3) headers.Authorization = 'Bearer ' + key;
    }
    // One controller joins the caller's signal and our own timers.
    const ctl = new AbortController();
    let timedOut = false, timer = null;
    const arm = (ms) => { clearTimeout(timer); timer = setTimeout(() => { timedOut = true; ctl.abort(); }, ms); };
    if (opts.signal) { if (opts.signal.aborted) ctl.abort(); else opts.signal.addEventListener('abort', () => ctl.abort(), { once: true }); }
    let text = '';
    const lost = (e) => {
      if (timedOut) return capFail('error', 'timeout', text, 'client_timeout');
      if (e && e.name === 'AbortError') return e;
      return capFail('error', 'network', text, navigator.onLine === false ? 'offline' : 'network');
    };
    arm(CLIENT_START_MS);
    try {
      let res;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({ prompt: String(prompt || ''), modelTier: opts.modelTier === 'default' ? 'default' : 'quick', images, kind: sampleKind(prompt) }),
          signal: ctl.signal,
        });
      } catch (e) { throw lost(e); }
      const ctype = res.headers.get('content-type') || '';
      if (!res.ok && ctype.indexOf('text/event-stream') === -1) {
        let code = res.status === 429 ? 'rate_limited' : 'error', why = res.status === 429 ? 'limit' : res.status >= 500 ? 'upstream' : '';
        try { const j = await res.json(); if (j && j.code) code = j.code; if (j && j.why) why = j.why; } catch (e2) {}
        throw capFail(code, code, '', why);
      }
      if (!res.ok || !res.body || !res.body.getReader) throw capFail(res.status === 429 ? 'rate_limited' : 'error', 'bad response', '', res.status === 429 ? 'limit' : 'upstream');
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '', truncated = false, finished = false;
      while (true) {
        let step;
        try { step = await reader.read(); } catch (e) { throw lost(e); }
        arm(CLIENT_IDLE_MS);
        if (step.done) break;
        buf += dec.decode(step.value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, idx); buf = buf.slice(idx + 2);
          const dataLine = block.split('\n').filter((l) => l.indexOf('data:') === 0).map((l) => l.slice(5).trim()).join('\n');
          if (!dataLine) continue;
          let data;
          try { data = JSON.parse(dataLine); } catch (e3) { continue; }
          if (data.error) throw capFail(data.code || 'error', data.code, data.wipe ? '' : text, data.why);
          if (data.delta) { text += data.delta; if (opts.onText) opts.onText({ text }); }
          if (data.done) { truncated = !!data.truncated; finished = true; }
        }
      }
      // A stream that ends without a done event was cut off on the way here.
      if (!finished) { if (!text) throw capFail('error', 'cut off', '', 'network'); truncated = true; }
      return { text, truncated };
    } finally { clearTimeout(timer); }
  }
  sample.limits = async () => ({ images: { maxCount: 1, maxInputBytes: 1500000, mediaTypes: ['image/jpeg'] } });
  return sample;
}
function voiceScore(v) {
  const n = ((v.name || '') + ' ' + (v.lang || '')).toLowerCase();
  let s = 0;
  if (/^en\b|en-/.test((v.lang || '').toLowerCase())) s += 3;
  if (/en-gb|en-uk|uk english|british/.test(n)) s += 4;
  if (/daniel|arthur|grandpa|santa|rishi|fred|geraint|male|david/.test(n)) s += 6;
  if (/google uk english male|microsoft george|microsoft ryan/.test(n)) s += 3;
  if (/child|samantha|victoria|karen|moira|fiona|female/.test(n)) s -= 2;
  if (v.localService) s += 1;
  return s;
}
function makeTts() {
  if (!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance) return null;
  let picked = null;
  const choose = () => {
    const voices = speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    picked = voices.slice().sort((a, b) => voiceScore(b) - voiceScore(a))[0];
    return picked;
  };
  try { speechSynthesis.addEventListener('voiceschanged', choose); } catch (e) {}
  choose();
  return {
    stop() { try { speechSynthesis.cancel(); } catch (e) {} },
    speak(text, opts) {
      return new Promise((resolve) => {
        try {
          const u = new SpeechSynthesisUtterance(String(text || '').slice(0, 1950));
          const voice = picked || choose();
          if (voice) u.voice = voice;
          u.rate = (opts && opts.rate) || 0.9;
          u.pitch = 0.82;
          u.onend = () => resolve();
          u.onerror = () => resolve();
          speechSynthesis.cancel();
          speechSynthesis.speak(u);
        } catch (e) { resolve(); }
      });
    },
  };
}
function makeDownloads() {
  return {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement('a');
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = filename || 'north-pole-quill.png';
      a.rel = 'noopener';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2500);
    },
  };
}
function makeDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  let rec = null, finalCb = () => {}, partialCb = () => {}, stateCb = () => {};
  const emit = (state) => { try { stateCb({ state }); } catch (e) {} };
  return {
    onFinal(cb) { finalCb = cb || finalCb; },
    onPartial(cb) { partialCb = cb || partialCb; },
    onState(cb) { stateCb = cb || stateCb; },
    start() {
      return new Promise((resolve, reject) => {
        try {
          rec = new SR();
          rec.lang = (navigator.language || 'en-US');
          rec.interimResults = true;
          rec.continuous = false;
          rec.onresult = (ev) => {
            let finalText = '', partial = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              const piece = ev.results[i][0] ? ev.results[i][0].transcript : '';
              if (ev.results[i].isFinal) finalText += piece; else partial += piece;
            }
            if (partial) partialCb({ text: partial });
            if (finalText) finalCb({ text: finalText });
          };
          rec.onerror = (ev) => {
            emit('idle');
            const denied = ev && (ev.error === 'not-allowed' || ev.error === 'service-not-allowed');
            if (denied) reject(capFail('not_granted'));
          };
          rec.onend = () => emit('idle');
          rec.onstart = () => emit('listening');
          rec.start();
          resolve();
        } catch (e) {
          reject(capFail('not_granted'));
        }
      });
    },
    stop() { try { if (rec) rec.stop(); } catch (e) {} return Promise.resolve(); },
  };
}
function resolveCap(name) {
  const mock = window.__nppCaps;
  if (mock && Object.prototype.hasOwnProperty.call(mock, name)) return mock[name];
  if (name === 'sample') return makeSample();
  if (name === 'tts') return makeTts();
  if (name === 'downloads') return makeDownloads();
  if (name === 'dictation') return makeDictation();
  return null;
}
const Cap = {
  _c: {},
  get(name) {
    if (!this._c[name]) this._c[name] = Promise.resolve().then(() => resolveCap(name));
    return this._c[name];
  },
};

/* Kids (optional): first names kept on this device only. A letter never needs one. */
const KIDS_MAX = 8;
function cleanKidName(v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24); }
const KNOW_KEYS = ['interests', 'family', 'wins', 'wishes', 'extra', 'avoid'];
const KNOW_LIM = { interests: 300, family: 300, wins: 300, wishes: 300, extra: 800, avoid: 200 };
function emptyKnows() { const o = {}; for (const k of KNOW_KEYS) o[k] = ''; return o; }
function cleanKnows(raw) {
  const o = emptyKnows();
  if (!raw || typeof raw !== 'object') return o;
  for (const k of KNOW_KEYS) o[k] = String(raw[k] == null ? '' : raw[k]).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, KNOW_LIM[k]);
  return o;
}
function knowsHasContent(n) { return !!n && KNOW_KEYS.some((k) => (n[k] || '').trim()); }
/* Shared / "No name" notes used to live in npp:notes and npp:avoid. Those keys stay in sync. */
function loadSharedKnows() {
  const saved = store.get('knows', null);
  if (saved && typeof saved === 'object') return cleanKnows(saved);
  return cleanKnows({ extra: store.get('notes', '') || '', avoid: store.get('avoid', '') || '' });
}
function formatKnows(n) {
  if (!n) return '';
  const parts = [];
  if ((n.interests || '').trim()) parts.push('Interests: ' + n.interests.trim());
  if ((n.family || '').trim()) parts.push('Family, siblings or pets: ' + n.family.trim());
  if ((n.wins || '').trim()) parts.push('Wins this year: ' + n.wins.trim());
  if ((n.wishes || '').trim()) parts.push('Wishes (do not promise these): ' + n.wishes.trim());
  if ((n.extra || '').trim()) parts.push(n.extra.trim());
  return parts.join('\n').slice(0, 1200);
}
function cleanKids(list) {
  const out = [], seen = {};
  for (const k of Array.isArray(list) ? list : []) {
    const name = cleanKidName(k && k.name), id = k && typeof k.id === 'string' ? k.id.replace(/[^a-z0-9]/gi, '').slice(0, 20) : '';
    if (!name || !id || seen[id] || out.length >= KIDS_MAX) continue;
    seen[id] = 1; out.push({ id, name, notes: cleanKnows(k.notes) });
  }
  return out;
}

/* App state */
const S = {
  settings: Object.assign({ len: 'medium', hand: 'script', tier: 'auto', aloud: 'off', sfx: 'on', doors: 'daily' }, store.get('settings', {})),
  notes: store.get('notes', ''), // legacy key, kept in sync with shared knows.extra
  avoid: store.get('avoid', ''),
  shared: loadSharedKnows(),
  name: store.get('name', ''),
  letters: store.get('letters', []),
  kids: cleanKids(store.get('kids', [])),
  kidId: null, // who is writing right now (this visit only)
  gFilter: 'all', mFilter: 'all', nFilter: 'none', // filters: 'all', 'none' or a kid id
  elves: store.get('elves', []),
  seenWelcome: store.get('seenWelcome', false),
};
function saveLetters() {
  // keep the newest 14 (per child once there are kids); never store image blobs or in-flight promises
  const whose = (l) => l.kidId || '';
  const keep = new Set(), counts = {}, cap = S.letters.some((l) => l.welcome) ? 13 : 14;
  for (let i = S.letters.length - 1; i >= 0; i--) { const l = S.letters[i]; if (l.welcome) { keep.add(l); continue; } const k = whose(l); counts[k] = (counts[k] || 0) + 1; if (counts[k] <= cap) keep.add(l); }
  if (keep.size !== S.letters.length) S.letters = S.letters.filter((l) => keep.has(l));
  const plain = (slimFrom) => S.letters.map((l, i) => { const o = {}; for (const k in l) if (k !== 'image' && k[0] !== '_') o[k] = l[k]; if (i < slimFrom) o.thumb = null; return o; });
  if (!store.set('letters', plain(0))) store.set('letters', plain(S.letters.length - 3));
}
