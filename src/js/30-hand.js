/* ---------- Handwriting: real pen strokes, laid out and inked one at a time ---------- */
const FONTS = /*FONTS*/null;
const HANDS = {
  script: { font: 'EMSAllure', k: 1, lh: 1.14, track: 0, contrast: 1 },
  print: { font: 'EMSElfin', k: 0.84, lh: 1.26, track: 0.03, contrast: 0.55 },
  sign: { font: 'HersheyScriptMed', k: 1, lh: 1.2, track: 0, contrast: 0.8 },
};
/* Script swashes (EMSAllure) reach ~0.39em left of the glyph origin and ~0.34em
   past the advance. Size-relative side pads keep those strokes, plus pen width,
   inside the canvas instead of clipping against x=0. */
function inkPads(size) {
  const side = Math.ceil(Math.max(16, (size || 36) * 0.45 + 8));
  return { left: side, right: side };
}

function normText(s) {
  return String(s == null ? '' : s)
    .replace(/[‘’ʼ`´]/g, "'").replace(/[“”«»]/g, '"').replace(/…/g, '...')
    .replace(/[–—]/g, ' - ').replace(/\r/g, '').replace(/\t/g, ' ').replace(/[*_#~^|\\<>{}\[\]]/g, '');
}
function glyphFor(font, ch) {
  const g = FONTS[font].g;
  if (g[ch]) return g[ch];
  const base = ch.normalize ? ch.normalize('NFD')[0] : ch;
  return g[base] || null;
}

const RTL_RE = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/, NOSPACE_RE = /[\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF\uF900-\uFAFF]/;
let _mctx = null;
function fallbackWidth(txt, font) { if (!_mctx) _mctx = document.createElement('canvas').getContext('2d'); _mctx.font = font; return _mctx.measureText(txt).width; }
function graphemes(s) { try { return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment); } catch (e) { return Array.from(s); } }
function needsFallback(font, word) { for (const ch of word) { if (!glyphFor(font, ch) && /\p{L}/u.test(ch)) return true; } return false; }

function chaikin(p) {
  const n = p.length / 2;
  if (n < 3) return p;
  const out = [p[0], p[1]];
  for (let i = 0; i < n - 1; i++) {
    const x0 = p[i * 2], y0 = p[i * 2 + 1], x1 = p[i * 2 + 2], y1 = p[i * 2 + 3];
    out.push(x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25, x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75);
  }
  out.push(p[n * 2 - 2], p[n * 2 - 1]);
  return out;
}
function resample(p, step) {
  const n = p.length / 2;
  if (n < 2) return [p[0], p[1], p[0] + 0.01, p[1] + 0.01];
  const out = [p[0], p[1]];
  let acc = 0;
  for (let i = 1; i < n; i++) {
    let x0 = p[i * 2 - 2], y0 = p[i * 2 - 1];
    const x1 = p[i * 2], y1 = p[i * 2 + 1];
    let d = Math.hypot(x1 - x0, y1 - y0);
    while (acc + d >= step) {
      const t = (step - acc) / d;
      x0 = x0 + (x1 - x0) * t; y0 = y0 + (y1 - y0) * t;
      out.push(x0, y0);
      d = Math.hypot(x1 - x0, y1 - y0); acc = 0;
    }
    acc += d;
  }
  if (acc > step * 0.3 || out.length < 4) out.push(p[n * 2 - 2], p[n * 2 - 1]);
  return out;
}

/* A document made of blocks (text, doodles, flourishes). Blocks become strokes. */
class InkDoc {
  constructor({ width, seed = 1, left = 0, right = 0 }) {
    this.blocks = []; this.seed = seed; this.padL = left; this.padR = right; this.closed = false;
    this.reset(width);
  }
  reset(width) {
    this.width = width; this.strokes = []; this.cy = 0; this.height = 0; this.next = 0; this.lineCount = 0;
    for (const b of this.blocks) { b.laid = 0; b.started = false; b.done = false; b.line = null; b.rtl = null; b.rtlStarted = false; }
    this._lay();
  }
  text(opts) {
    const b = Object.assign({ kind: 'text', hand: 'script', size: 36, color: '#15392b', align: 'left', indent: 0, gap: 0, tokens: [], buf: '', closed: false, laid: 0, widthK: 1 }, opts);
    this.blocks.push(b);
    if (opts.text != null) { this.append(b, opts.text); this.close(b); }
    return b;
  }
  doodle(polys, opts) {
    const b = Object.assign({ kind: 'doodle', polys, box: 130, color: '#15392b', align: 'center', gap: 10, closed: true, laid: 0 }, opts);
    this.blocks.push(b); this._lay(); return b;
  }
  flourish(opts) {
    const b = Object.assign({ kind: 'flourish', w: 180, h: 16, color: '#15392b', align: 'right', gap: 0, closed: true, laid: 0 }, opts);
    this.blocks.push(b); this._lay(); return b;
  }
  append(b, str) {
    b.buf += normText(str);
    this._tokenize(b, false); this._lay();
  }
  close(b) { if (b.closed) return; b.closed = true; this._tokenize(b, true); this._lay(); }
  finish() { for (const b of this.blocks) if (!b.closed) this.close(b); this.closed = true; }
  _tokenize(b, final) {
    let s = b.buf;
    for (;;) {
      let m = /^(\s+)(?=\S)/.exec(s);
      if (m) {
        const nl = (m[1].match(/\n/g) || []).length;
        if (b.tokens.length) b.tokens.push({ t: nl >= 2 ? 'par' : nl === 1 ? 'nl' : 'sp' });
        s = s.slice(m[1].length); continue;
      }
      m = /^(\S+)(?=\s)/.exec(s);
      if (m) { b.tokens.push({ t: 'w', s: m[1] }); s = s.slice(m[1].length); continue; }
      break;
    }
    if (final) { const w = s.trim(); if (w) b.tokens.push({ t: 'w', s: w }); s = ''; }
    b.buf = s;
  }
  _lay() {
    while (this.next < this.blocks.length) {
      const b = this.blocks[this.next];
      if (b.kind === 'text') {
        if (b.align !== 'left' && !b.closed) return; // needs the whole line to place it
        this._layText(b);
        if (!b.closed || b.laid < b.tokens.length) return;
        this._endText(b);
      } else if (b.kind === 'doodle') this._layDoodle(b);
      else this._layFlourish(b);
      b.done = true; this.next++;
    }
  }
  _push(pts, b, wait, step, base, contrast) {
    this.strokes.push({ p: pts, color: b.color, wait, step, base, contrast, block: b });
  }
  _layText(b) {
    const H = HANDS[b.hand], f = FONTS[H.font], size = b.size * H.k, k = size / f.em;
    const left = this.padL + b.indent, right = this.width - this.padR, lh = b.size * H.lh;
    const step = Math.max(1.3, size * 0.05), base = size * 0.036 * b.widthK;
    if (!b.started) {
      b.started = true; this.cy += b.gap;
      b.line = { x: left, base: this.cy + b.size * 0.86, from: this.strokes.length, n: this.lineCount++, pend: 300 };
      if (this.strokes.length) b.line.pend = 380;
    }
    const L = b.line;
    const flushAlign = () => {
      if (b.align === 'left' || b.rtl) return;
      const shift = (right - L.x) * (b.align === 'center' ? 0.5 : 1);
      for (let i = L.from; i < this.strokes.length; i++) { const p = this.strokes[i].p; for (let j = 0; j < p.length; j += 2) p[j] += shift; }
    };
    const newline = (extra) => { flushAlign(); L.x = b.rtl ? right : left; L.base += lh + (extra || 0); L.from = this.strokes.length; L.n = this.lineCount++; };
    for (; b.laid < b.tokens.length; b.laid++) {
      const tk = b.tokens[b.laid];
      if (tk.t === 'sp') { if (!b.rtl) L.x += f.g[' '][0] * k * 0.92; continue; }
      if (tk.t === 'nl') { newline(0); L.pend = Math.max(L.pend, 200); continue; }
      if (tk.t === 'par') { newline(lh * 0.42); L.pend = Math.max(L.pend, 460); continue; }
      const r = rng(this.seed ^ hashStr(this.next + ':' + b.laid + tk.s));
      const sc = 1 + (r() - 0.5) * 0.06, dy = (r() - 0.5) * size * 0.06, slant = (r() - 0.5) * 0.05;
      if (needsFallback(H.font, tk.s)) { // a script the pen cannot write stroke by stroke: the quill sets it down word by word
        if (b.rtl == null) b.rtl = RTL_RE.test(tk.s);
        if (b.rtl && !b.rtlStarted) { b.rtlStarted = true; L.x = right; }
        const font = `${Math.round(b.size * 0.6)}px "Segoe Script", "Snell Roundhand", "Apple Chancery", cursive, serif`;
        const units = NOSPACE_RE.test(tk.s) ? graphemes(tk.s) : [tk.s];
        let firstU = true;
        for (const u of units) {
          const uw = fallbackWidth(u, font);
          if (b.rtl) { if (L.x - uw < left && L.x < right - 1) { L.x = right; L.base += lh; L.n = this.lineCount++; } L.x -= uw; }
          else if (L.x + uw > right && L.x > left + 1) newline(0);
          this.strokes.push({ p: [L.x, L.base + dy, L.x + uw, L.base + dy], txt: u, font, color: b.color, wait: firstU ? L.pend + 70 : 40, step: Math.max(1, uw), base, contrast: 0, block: b });
          if (!b.rtl) L.x += uw;
          firstU = false; L.pend = 0;
        }
        if (b.rtl) L.x -= f.g[' '][0] * k * 0.92;
        this.height = Math.max(this.height, L.base + b.size * 0.34);
        continue;
      }
      if (b.rtl) { // Latin word inside right-to-left text
        let w0 = 0; for (const ch of Array.from(tk.s)) { const g = glyphFor(H.font, ch); if (g) w0 += g[0] * k * sc * (1 + H.track); }
        if (L.x - w0 < left && L.x < right - 1) { L.x = right; L.base += lh; L.n = this.lineCount++; }
        L.x -= w0;
      }
      let w = 0; const chars = Array.from(tk.s);
      for (const ch of chars) { const g = glyphFor(H.font, ch); if (g) w += g[0] * k * sc * (1 + H.track); }
      if (!b.rtl && L.x + w > right && L.x > left + 1) newline(0);
      let x = L.x, first = true, newGlyph = false;
      for (const ch of chars) {
        const g = glyphFor(H.font, ch); if (!g) continue;
        for (const st of g[1]) {
          let pts = new Array(st.length);
          for (let i = 0; i < st.length; i += 2) {
            const gx = st[i], gy = st[i + 1];
            const X = x + (gx + gy * slant) * k * sc;
            pts[i] = X; pts[i + 1] = L.base + dy - gy * k * sc + Math.sin(X * 0.011 + L.n * 1.3) * size * 0.028;
          }
          pts = resample(chaikin(chaikin(pts)), step);
          this._push(pts, b, first ? L.pend + 70 : newGlyph ? 34 : 12, step, base, H.contrast);
          first = false; newGlyph = false; L.pend = 0;
        }
        x += g[0] * k * sc * (1 + H.track); newGlyph = true;
      }
      if (b.rtl) { L.x -= f.g[' '][0] * k * 0.92; this.height = Math.max(this.height, L.base + b.size * 0.34); continue; }
      L.x = x;
      const last = tk.s[tk.s.length - 1];
      if ('.!?'.includes(last)) L.pend = 240; else if (',;:'.includes(last)) L.pend = 120;
      this.height = Math.max(this.height, L.base + b.size * 0.34);
    }
  }
  _endText(b) {
    const L = b.line;
    if (b.align !== 'left' && !b.rtl) { const right = this.width - this.padR; const shift = (right - L.x) * (b.align === 'center' ? 0.5 : 1); for (let i = L.from; i < this.strokes.length; i++) { const p = this.strokes[i].p; for (let j = 0; j < p.length; j += 2) p[j] += shift; } }
    this.cy = L.base + b.size * 0.34; this.height = Math.max(this.height, this.cy);
  }
  _layDoodle(b) {
    this.cy += b.gap;
    const avail = this.width - this.padL - this.padR, box = Math.min(b.box, avail);
    const x0 = this.padL + (b.align === 'center' ? (avail - box) / 2 : b.align === 'right' ? avail - box : 0), y0 = this.cy, k = box / 100;
    let first = true;
    for (const poly of b.polys) {
      if (poly.length < 4) continue;
      let pts = poly.map((v, i) => (i % 2 ? y0 + v * k : x0 + v * k));
      pts = resample(chaikin(pts), 1.6);
      this._push(pts, b, first ? 520 : 70, 1.6, Math.max(1.1, box * 0.0105), 0.5);
      first = false;
    }
    this.cy += box + 6; this.height = Math.max(this.height, this.cy);
  }
  _layFlourish(b) {
    this.cy += b.gap;
    const avail = this.width - this.padL - this.padR, w = Math.min(b.w, avail);
    const x0 = this.padL + (b.align === 'right' ? avail - w : b.align === 'center' ? (avail - w) / 2 : 0), y0 = this.cy + b.h;
    const pts = [];
    for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push(x0 + t * w - Math.sin(t * TAU * 1.5) * w * 0.03, y0 + Math.sin(t * TAU * 1.5 + 0.6) * b.h * (1 - t * 0.85)); }
    this._push(resample(pts, 1.6), b, 160, 1.6, 1.5, 0.9);
    this.cy += b.h * 2 + 4; this.height = Math.max(this.height, this.cy);
  }
}

const _mix = {};
function mixHex(a, b, t) { const key = a + b + Math.round(t * 12); if (_mix[key]) return _mix[key]; const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), ch = (sh) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * t); return (_mix[key] = `rgb(${ch(16)},${ch(8)},${ch(0)})`); }
function inkStroke(ctx, st, from, to, state, color) {
  // pointed-pen model: pressure on downstrokes, hairline on upstrokes
  const p = st.p;
  if (st.txt) { if (from === 0) { ctx.fillStyle = color || st.color; ctx.font = st.font; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillText(st.txt, p[0], p[1]); } return; }
  ctx.strokeStyle = color || st.color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = from; i < to; i++) {
    const x0 = p[i * 2], y0 = p[i * 2 + 1], x1 = p[i * 2 + 2], y1 = p[i * 2 + 3];
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
    const down = Math.max(0, dy / d);
    const target = st.base * (0.62 + st.contrast * 1.3 * Math.pow(down, 1.25) + 0.12 * Math.abs(dx / d));
    state.w = state.w ? state.w + (target - state.w) * 0.3 : target * 1.25;
    ctx.lineWidth = state.w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
}
function paintDoc(ctx, doc, uptoStroke, partial) {
  const n = Math.min(uptoStroke, doc.strokes.length);
  for (let i = 0; i < n; i++) { const st = doc.strokes[i]; inkStroke(ctx, st, 0, st.p.length / 2 - 1, { w: 0 }); }
  if (partial && doc.strokes[n]) inkStroke(ctx, doc.strokes[n], 0, partial, { w: 0 });
}

/* The animator: moves the quill and lays ink in real time. */
class Scribe {
  constructor({ host, ink, wet = null, quill = null, speed = 1, follow = false, sound = true, sparkle = true, minH = 0, wetColor = '#ffd77a', padBottom = 26, full = false, always = false, lens = null, onDone = null }) {
    Object.assign(this, { host, ink, wet, quill, speed, follow, sound, sparkle, minH, wetColor, padBottom, full, always, lens, onDone });
    this.cam = null; this.lensOn = !!lens;
    this.ictx = ink.getContext('2d'); this.wctx = wet ? wet.getContext('2d') : null;
    this.doc = null; this.si = 0; this.pi = 0; this.wait = 0; this.cur = null; this.state = { w: 0 };
    this.pen = { x: 0, y: 0, down: false }; this.running = false; this.done = false; this.instant = false;
    this.cw = 0; this.chh = 0; this.dpr = 1; this.lastUser = 0; this.t = 0; this.raf = 0; this.dust = 0;
    this._frame = this._frame.bind(this);
  }
  attach(doc) { this.doc = doc; this.si = 0; this.pi = 0; this.cur = null; this.done = false; this.instant = this.always ? false : reduceMotion(); this.cam = null; this.fit(true); }
  get pxPerSec() { return 940 * this.speed * (this.rateK || 1); }
  fit(force) {
    const w = this.host.clientWidth; if (!w) return;
    let h;
    if (this.done || this.instant || this.full) h = this.doc.height + this.padBottom;
    else { const st = this.cur || this.doc.strokes[Math.min(this.si, this.doc.strokes.length - 1)]; const y = st ? st.p[1] : 0; const lh = st && st.block.size ? st.block.size * 1.2 : 40; h = Math.min(this.doc.height + this.padBottom, y + lh * 1.9); }
    h = Math.max(this.minH, Math.ceil(h));
    if (!force && w === this.cw && h <= this.chh) return;
    if (!force && w === this.cw) h = Math.max(h, this.chh);
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    for (const c of [this.ink, this.wet]) { if (!c) continue; c.width = Math.round(w * this.dpr); c.height = Math.round(h * this.dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; }
    this.host.style.height = h + 'px';
    this.cw = w; this.chh = h;
    this.ictx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.wctx) this.wctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    paintDoc(this.ictx, this.doc, this.si, this.cur ? this.pi : 0);
  }
  relayout() { // after a width change: same strokes, new positions
    const w = this.host.clientWidth; if (!w || !this.doc || w === this.doc.width) return;
    this.doc.reset(w); this.cur = null; this.pi = 0; this.wait = 0; this.cw = 0; this.fit(true);
  }
  start() { if (this.running) return; this.running = true; this.last = performance.now(); if (this.quill) this.quill.classList.add('on'); this.raf = requestAnimationFrame(this._frame); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); if (this.sound) Sound.scratchLevel(0); }
  skip() { this.instant = true; }
  resume() { this.done = false; this.start(); }
  userMoved() { this.lastUser = performance.now(); }
  _placeQuill(lift, bob) {
    if (!this.quill) return;
    const wob = Math.sin(this.t * 17) * (this.pen.down ? 2.2 : 0.6) + (this.pen.vx || 0) * 3;
    this.quill.style.transform = `translate(${this.pen.x.toFixed(1)}px, ${(this.pen.y - lift + (bob || 0)).toFixed(1)}px) rotate(${wob.toFixed(2)}deg)`;
  }
  /* Close-up: a magnified view that follows the nib, so each stroke is easy to see on a small screen. */
  _drawLens(resting) {
    const L = this.lens, lw = L.clientWidth, lh = L.clientHeight; if (!lw || !lh) return;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    if (L.width !== Math.round(lw * d) || L.height !== Math.round(lh * d)) { L.width = Math.round(lw * d); L.height = Math.round(lh * d); }
    const c = L.getContext('2d'), z = this.lensZoom || 2.3, sw = lw / z, sh = lh / z;
    const tx = this.pen.x - sw * 0.5, ty = this.pen.y - sh * 0.58;
    if (!this.cam) this.cam = { x: tx, y: ty };
    this.cam.x += (tx - this.cam.x) * 0.1; this.cam.y += (ty - this.cam.y) * 0.1;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = '#f7ecd4'; c.fillRect(0, 0, lw, lh);
    // re-ink the nearby strokes as vectors so the close-up stays sharp; fresh ink glows gold, then dries
    c.save(); c.scale(z, z); c.translate(-this.cam.x, -this.cam.y);
    const S2 = this.doc.strokes, x0 = this.cam.x - 60, x1 = this.cam.x + sw + 60, y0 = this.cam.y - 70, y1 = this.cam.y + sh + 70, wet = '#d9a93a';
    for (let i = Math.min(this.si, S2.length) - 1; i >= 0; i--) {
      const st = S2[i], p = st.p, y = p[1];
      if (y > y1) continue; if (y < y0) { if (y < y0 - 400) break; continue; }
      if (p[0] > x1 || p[p.length - 2] < x0 - 200) continue;
      const age = resting || st.doneAt == null ? 9 : this.t - st.doneAt;
      inkStroke(c, st, 0, p.length / 2 - 1, { w: 0 }, age < 1.5 && !st.txt ? mixHex(wet, st.color, age / 1.5) : null);
    }
    if (this.cur && this.pi > 0) inkStroke(c, this.cur, 0, this.pi, { w: 0 }, wet);
    c.restore();
    const px = (this.pen.x - this.cam.x) * z, py = (this.pen.y - this.cam.y - (this.pen.down ? 0 : 13)) * z;
    if (this.pen.down) { c.fillStyle = 'rgba(255,215,122,.45)'; c.beginPath(); c.arc(px, py, 6, 0, TAU); c.fill(); }
    const q = Scribe.quillImage();
    if (q && q.complete && q.naturalWidth) { const s2 = Math.min(1.25, (lw - px - 6) / 120); if (s2 > 0.4) { c.save(); c.translate(px, py); c.rotate((Math.sin(this.t * 17) * (this.pen.down ? 2.2 : 0.6) + (this.pen.vx || 0) * 3) * Math.PI / 180); c.shadowColor = 'rgba(60,40,10,.3)'; c.shadowBlur = 10; c.shadowOffsetX = 9; c.shadowOffsetY = 14; c.drawImage(q, -2 * s2, -118 * s2, 120 * s2, 120 * s2); c.restore(); } }
  }
  static quillImage() {
    if (!Scribe._q) { const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="240" height="240"><defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#fff8e6"/><stop offset=".6" stop-color="#f1dfc0"/><stop offset="1" stop-color="#d94a3c"/></linearGradient></defs><path d="M2 118 L30 86" stroke="#3b2a1a" stroke-width="3" stroke-linecap="round"/><path d="M26 92C30 62 58 22 114 6 104 54 70 92 34 98z" fill="url(#g)" stroke="#b9975c" stroke-width="1.2"/><path d="M30 90C52 64 80 34 110 10" fill="none" stroke="#b9975c" stroke-width="1.3"/><path d="M44 74l-10-8M56 62l-12-8M68 50l-12-8M80 38l-11-7M48 78l12 4M60 66l13 3M72 54l13 2M84 42l12 0" stroke="#c9ab74" stroke-width="1" fill="none"/></svg>'; Scribe._q = new Image(); Scribe._q.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
    return Scribe._q;
  }
  _frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    const doc = this.doc, S2 = doc.strokes;
    let drew = false;
    if (this.instant) {
      if (this.si < S2.length) { const from = this.si, fromPi = this.cur ? this.pi : 0; this.si = S2.length; this.cur = null; this.pi = 0; this.fit(true); drew = from !== this.si || fromPi; }
    } else {
      let budget = dt * this.pxPerSec, guard = 0;
      while (budget > 0 && guard++ < 400) {
        if (!this.cur) {
          if (this.si >= S2.length) break;
          this.cur = S2[this.si]; this.pi = 0; this.state = { w: 0 };
          const sx = this.cur.p[0], sy = this.cur.p[1];
          const travel = this.si === 0 ? 0 : Math.hypot(sx - this.pen.x, sy - this.pen.y);
          this.wait = (this.cur.wait / 1000) / Math.max(1, this.speed * 0.9) + travel / (this.pxPerSec * 2.4);
          this.from = { x: this.si === 0 ? sx : this.pen.x, y: this.si === 0 ? sy : this.pen.y }; this.wait0 = this.wait; this.pen.down = false;
          this.fit(false);
        }
        if (this.wait > 0) {
          const use = Math.min(this.wait, budget / this.pxPerSec); this.wait -= use; budget -= use * this.pxPerSec;
          const u = this.wait0 > 0 ? 1 - this.wait / this.wait0 : 1, e = u * u * (3 - 2 * u);
          this.pen.x = lerp(this.from.x, this.cur.p[0], e); this.pen.y = lerp(this.from.y, this.cur.p[1], e);
          if (this.wait > 0.0001) break;
          this.pen.down = true;
        }
        const n = this.cur.p.length / 2 - 1;
        const steps = Math.min(n - this.pi, Math.max(1, Math.floor(budget / this.cur.step)));
        inkStroke(this.ictx, this.cur, this.pi, this.pi + steps, this.state);
        if (this.wctx) { const keep = this.cur.color; this.cur.color = this.wetColor; inkStroke(this.wctx, this.cur, this.pi, this.pi + steps, { w: this.state.w }); this.cur.color = keep; }
        this.pi += steps; budget -= steps * this.cur.step; drew = true;
        const px = this.cur.p[this.pi * 2], py = this.cur.p[this.pi * 2 + 1];
        this.pen.vx = clamp((px - this.pen.x) / 6, -1, 1); this.pen.x = px; this.pen.y = py;
        if (this.pi >= n) { this.cur.doneAt = this.t; this.si++; this.cur = null; this.pen.down = false; }
      }
    }
    // wet-ink shimmer fades in a band around the pen
    if (this.wctx && !this.instant) { const c = this.wctx; c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,0.05)'; c.fillRect(0, this.pen.y - 170, this.cw, 260); c.restore(); }
    if (this.sound) Sound.scratchLevel(drew && this.pen.down ? 0.55 + Math.random() * 0.45 : 0);
    if (this.sparkle && drew && this.pen.down && (this.dust += dt) > 0.07) { this.dust = 0; const r = this.host.getBoundingClientRect(); FX.dust(r.left + this.pen.x, r.top + this.pen.y); }
    const starving = this.si >= S2.length && !this.cur;
    this._placeQuill(this.pen.down ? 0 : 13, starving ? Math.sin(this.t * 3) * 4 - 6 : 0);
    if (this.lens && this.lensOn) this._drawLens(starving);
    if (this.follow && now - this.lastUser > 3500 && !this.instant) {
      const r = this.host.getBoundingClientRect(), y = r.top + this.pen.y, vh = window.innerHeight;
      if (y > vh * 0.62) window.scrollBy(0, Math.min(18, (y - vh * 0.56) * 0.14));
      else if (y < 90) window.scrollBy(0, Math.max(-18, (y - 140) * 0.14));
    }
    if (starving && doc.closed) {
      this.done = true; this.running = false; this.fit(true);
      if (this.lens && this.lensOn) this._drawLens(true);
      if (this.wctx) this.wctx.clearRect(0, 0, this.cw, this.chh);
      if (this.sound) Sound.scratchLevel(0);
      if (this.quill) { this.quill.style.transform = `translate(${(this.pen.x + 26).toFixed(1)}px, ${(this.pen.y - 46).toFixed(1)}px) rotate(-14deg)`; this.quill.classList.remove('on'); }
      if (this.onDone) this.onDone();
      return;
    }
    this.raf = requestAnimationFrame(this._frame);
  }
}
