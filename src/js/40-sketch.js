/* ---------- The child's paper: pressure-aware drawing with crayons, glitter and stamps ---------- */
const STAMPS = {
  star(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = '#f2b632'; c.fill(); c.strokeStyle = '#c98a12'; c.lineWidth = r * 0.08; c.stroke(); },
  heart(c, r) { c.beginPath(); c.moveTo(0, r * 0.85); c.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.6, -r * 1.1, 0, -r * 0.35); c.bezierCurveTo(r * 0.6, -r * 1.1, r * 1.5, -r * 0.2, 0, r * 0.85); c.fillStyle = '#d9413a'; c.fill(); },
  tree(c, r) { c.fillStyle = '#6b3f24'; c.fillRect(-r * 0.14, r * 0.6, r * 0.28, r * 0.4); c.fillStyle = '#1d8a63'; for (let i = 0; i < 3; i++) { const y = r * 0.65 - i * r * 0.5, w = r * (0.9 - i * 0.22); c.beginPath(); c.moveTo(0, y - r * 0.8); c.lineTo(w, y); c.lineTo(-w, y); c.fill(); } c.fillStyle = '#f2b632'; c.beginPath(); c.arc(0, -r * 1.05, r * 0.16, 0, TAU); c.fill(); c.fillStyle = '#d9413a'; [[-0.3, 0.3], [0.25, 0], [-0.1, -0.35], [0.4, 0.5]].forEach(([x, y]) => { c.beginPath(); c.arc(x * r, y * r, r * 0.09, 0, TAU); c.fill(); }); },
  gift(c, r) { c.fillStyle = '#3f7fd6'; c.fillRect(-r * 0.8, -r * 0.3, r * 1.6, r * 1.2); c.fillStyle = '#2f68b8'; c.fillRect(-r * 0.9, -r * 0.55, r * 1.8, r * 0.36); c.fillStyle = '#f2b632'; c.fillRect(-r * 0.13, -r * 0.55, r * 0.26, r * 1.45); c.strokeStyle = '#f2b632'; c.lineWidth = r * 0.14; c.beginPath(); c.ellipse(-r * 0.3, -r * 0.78, r * 0.3, r * 0.2, -0.4, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(r * 0.3, -r * 0.78, r * 0.3, r * 0.2, 0.4, 0, TAU); c.stroke(); },
  snowflake(c, r) { c.strokeStyle = '#5aa7e8'; c.lineWidth = r * 0.13; c.lineCap = 'round'; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.25, -r * 0.8); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.25, -r * 0.8); c.stroke(); c.restore(); } },
  cane(c, r) { c.lineCap = 'round'; c.lineWidth = r * 0.34; c.strokeStyle = '#d9413a'; c.beginPath(); c.moveTo(-r * 0.25, r); c.lineTo(-r * 0.25, -r * 0.45); c.arc(r * 0.15, -r * 0.45, r * 0.4, Math.PI, 0); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = r * 0.12; c.setLineDash([r * 0.16, r * 0.3]); c.stroke(); c.setLineDash([]); },
  reindeer(c, r) { c.fillStyle = '#8a5a34'; c.beginPath(); c.ellipse(0, r * 0.2, r * 0.62, r * 0.72, 0, 0, TAU); c.fill(); c.strokeStyle = '#6b3f24'; c.lineWidth = r * 0.12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * 0.35, -r * 0.4); c.lineTo(-r * 0.6, -r); c.moveTo(-r * 0.5, -r * 0.72); c.lineTo(-r * 0.85, -r * 0.8); c.moveTo(r * 0.35, -r * 0.4); c.lineTo(r * 0.6, -r); c.moveTo(r * 0.5, -r * 0.72); c.lineTo(r * 0.85, -r * 0.8); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * 0.24, 0, r * 0.14, 0, TAU); c.arc(r * 0.24, 0, r * 0.14, 0, TAU); c.fill(); c.fillStyle = '#222'; c.beginPath(); c.arc(-r * 0.22, 0.02 * r, r * 0.07, 0, TAU); c.arc(r * 0.26, 0.02 * r, r * 0.07, 0, TAU); c.fill(); c.fillStyle = '#e02f2f'; c.beginPath(); c.arc(0, r * 0.45, r * 0.2, 0, TAU); c.fill(); },
};

const Sketch = (() => {
  const cv = $('#sketch'), ctx = cv.getContext('2d');
  const COLORS = [['Ink blue', '#27305a'], ['Red', '#d9413a'], ['Green', '#1d8a63'], ['Sky blue', '#3f8fe0'], ['Yellow', '#f2b632'], ['Purple', '#8a4fd0'], ['Pink', '#f06aa8'], ['Brown', '#7a4a26'], ['Black', '#1a1a1a']];
  let items = [], cur = null, W = 0, H = 0, dpr = 1, lastPen = 0, activeId = null;
  let tool = { kind: 'pen', color: COLORS[0][1], size: 2, stamp: null };
  let onChange = null;
  const R = rng(99);

  function resize() {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    redraw();
  }
  const widthFor = (it, p, scale) => { const base = [0, 2.4, 4.6, 8.5][it.size] * (it.kind === 'crayon' ? 2.1 : it.kind === 'eraser' ? 5 : it.kind === 'glitter' ? 1.5 : 1); return Math.max(0.8, base * (0.45 + p * 1.1) * scale / 520); };

  function seg(c, it, i, scale) { // draw the segment ending at point i (normalized coords * scale)
    const p = it.pts, n = p.length / 3; if (n < 1) return;
    const X = (k) => p[k * 3] * scale, Y = (k) => p[k * 3 + 1] * scale, P = (k) => p[k * 3 + 2];
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.globalCompositeOperation = it.kind === 'eraser' ? 'destination-out' : 'source-over';
    const w = widthFor(it, P(i), scale);
    if (n === 1 || i === 0) { c.fillStyle = it.kind === 'glitter' ? `hsl(${it.hue % 360} 90% 55%)` : it.color; c.beginPath(); c.arc(X(0), Y(0), w / 2, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; return; }
    const ax = i >= 2 ? (X(i - 2) + X(i - 1)) / 2 : X(i - 1), ay = i >= 2 ? (Y(i - 2) + Y(i - 1)) / 2 : Y(i - 1);
    const bx = (X(i - 1) + X(i)) / 2, by = (Y(i - 1) + Y(i)) / 2;
    const path = () => { c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(X(i - 1), Y(i - 1), bx, by); };
    if (it.kind === 'crayon') {
      const rr = rng(it.seed + i * 31);
      c.strokeStyle = it.color;
      for (let k = 0; k < 4; k++) { c.globalAlpha = 0.28; c.lineWidth = w * (0.35 + rr() * 0.3); const ox = (rr() - 0.5) * w * 0.7, oy = (rr() - 0.5) * w * 0.7; c.beginPath(); c.moveTo(ax + ox, ay + oy); c.quadraticCurveTo(X(i - 1) + ox, Y(i - 1) + oy, bx + ox, by + oy); c.stroke(); }
      c.globalAlpha = 1;
    } else if (it.kind === 'glitter') {
      const hue = (it.hue + i * 7) % 360;
      c.strokeStyle = `hsl(${hue} 90% 55%)`; c.lineWidth = w; path(); c.stroke();
      const rr = rng(it.seed + i * 17);
      for (let k = 0; k < 2; k++) { c.fillStyle = k ? '#fff' : `hsl(${(hue + 60) % 360} 95% 70%)`; const ox = (rr() - 0.5) * w * 2.6, oy = (rr() - 0.5) * w * 2.6, sr = (0.6 + rr() * 1.6) * scale / 520; c.beginPath(); c.arc(bx + ox, by + oy, sr, 0, TAU); c.fill(); }
    } else { c.strokeStyle = it.color; c.lineWidth = w; path(); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
  }
  function drawItem(c, it, scale) {
    if (it.kind === 'stamp') { c.save(); c.translate(it.x * scale, it.y * scale); c.rotate(it.rot); STAMPS[it.stamp](c, it.r * scale); c.restore(); return; }
    const n = it.pts.length / 3;
    for (let i = 0; i < n; i++) seg(c, it, i, scale);
    if (n > 1 && it.kind !== 'crayon') { // finish the last half segment
      const p = it.pts, i = n - 1;
      c.globalCompositeOperation = it.kind === 'eraser' ? 'destination-out' : 'source-over';
      c.strokeStyle = it.kind === 'glitter' ? `hsl(${(it.hue + i * 7) % 360} 90% 55%)` : it.color; c.lineWidth = widthFor(it, p[i * 3 + 2], scale); c.lineCap = 'round';
      c.beginPath(); c.moveTo((p[i * 3 - 3] + p[i * 3]) / 2 * scale, (p[i * 3 - 2] + p[i * 3 + 1]) / 2 * scale); c.lineTo(p[i * 3] * scale, p[i * 3 + 1] * scale); c.stroke();
      c.globalCompositeOperation = 'source-over';
    }
  }
  function redraw() { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); for (const it of items) drawItem(ctx, it, W); }
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; };
  const pressure = (e) => (e.pointerType === 'pen' ? clamp(e.pressure || 0.5, 0.05, 1) : e.pointerType === 'touch' ? 0.5 : 0.5);

  cv.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'pen') lastPen = performance.now();
    if (e.pointerType === 'touch' && performance.now() - lastPen < 900) return; // palm rejection while a stylus is in use
    if (activeId !== null) return;
    e.preventDefault(); Sound.unlock();
    const [x, y] = pos(e);
    if (tool.stamp) {
      const it = { kind: 'stamp', stamp: tool.stamp, x, y, r: 0.055 + tool.size * 0.012, rot: (Math.random() - 0.5) * 0.5 };
      items.push(it); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawItem(ctx, it, W);
      Sound.pop(); FX.burst(e.clientX, e.clientY, 8, { speed: 110, size: 4 });
      if (onChange) onChange(); return;
    }
    activeId = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    cur = { kind: tool.kind, color: tool.color, size: tool.size, pts: [x, y, pressure(e)], seed: Math.floor(Math.random() * 1e6), hue: Math.floor(Math.random() * 360) };
    items.push(cur); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); seg(ctx, cur, 0, W);
    if (onChange) onChange();
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'pen') lastPen = performance.now();
    if (e.pointerId !== activeId || !cur) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const ev of (evs.length ? evs : [e])) {
      const [x, y] = pos(ev), n = cur.pts.length / 3, lx = cur.pts[n * 3 - 3], ly = cur.pts[n * 3 - 2];
      if (Math.hypot(x - lx, y - ly) * W < 1.6) continue;
      const lp = cur.pts[n * 3 - 1];
      cur.pts.push(x, y, lerp(lp, pressure(ev), 0.4));
      seg(ctx, cur, n, W);
      if (cur.kind === 'glitter' && Math.random() < 0.25) FX.dust(ev.clientX, ev.clientY);
    }
  });
  const end = (e) => { if (e.pointerId !== activeId) return; activeId = null; cur = null; redraw(); if (onChange) onChange(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
  cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  new ResizeObserver(() => resize()).observe(cv);

  return {
    COLORS,
    get tool() { return tool; },
    setTool(t) { Object.assign(tool, t); },
    set onChange(f) { onChange = f; },
    isEmpty() { return items.length === 0; },
    count() { return items.length; },
    undo() { items.pop(); redraw(); if (onChange) onChange(); },
    clear() { items = []; redraw(); if (onChange) onChange(); },
    resize,
    /* Flatten onto paper for Santa to read (and for the mailbox thumbnail). */
    render(width = 1000, lines = false) {
      const ratio = W ? H / W : 1.23, c = document.createElement('canvas'); c.width = width; c.height = Math.round(width * ratio);
      const g = c.getContext('2d'); g.fillStyle = '#fdf9ee'; g.fillRect(0, 0, c.width, c.height);
      const ink = document.createElement('canvas'); ink.width = c.width; ink.height = c.height; const ig = ink.getContext('2d');
      for (const it of items) drawItem(ig, it, width);
      if (lines) { g.strokeStyle = 'rgba(64,110,190,.25)'; g.lineWidth = width / 500; for (let y = width * 0.1; y < c.height; y += width * 0.074) { g.beginPath(); g.moveTo(0, y); g.lineTo(width, y); g.stroke(); } }
      g.drawImage(ink, 0, 0);
      return c;
    },
  };
})();
