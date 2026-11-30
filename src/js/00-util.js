'use strict';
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

/* Capabilities from the Claude viewer. Every one may be absent. */
const Cap = {
  _c: {},
  get(name) {
    if (!this._c[name]) {
      this._c[name] = (window.claude && typeof window.claude.use === 'function')
        ? Promise.resolve().then(() => window.claude.use(name)).catch(() => null)
        : Promise.resolve(null);
    }
    return this._c[name];
  },
};

/* App state */
const S = {
  settings: Object.assign({ len: 'medium', hand: 'script', tier: 'auto', aloud: 'off', sfx: 'on', doors: 'daily' }, store.get('settings', {})),
  notes: store.get('notes', ''),
  avoid: store.get('avoid', ''),
  name: store.get('name', ''),
  letters: store.get('letters', []),
  elves: store.get('elves', []),
  seenWelcome: store.get('seenWelcome', false),
};
function saveLetters() {
  // keep the newest 14; never store image blobs or in-flight promises
  if (S.letters.length > 14) { const w = S.letters.filter((l) => l.welcome), rest = S.letters.filter((l) => !l.welcome).slice(-13); S.letters = w.concat(rest); }
  const plain = (slimFrom) => S.letters.map((l, i) => { const o = {}; for (const k in l) if (k !== 'image' && k[0] !== '_') o[k] = l[k]; if (i < slimFrom) o.thumb = null; return o; });
  if (!store.set('letters', plain(0))) store.set('letters', plain(S.letters.length - 3));
}
