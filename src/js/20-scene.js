/* ---------- FX layer: sparkles and confetti above everything ---------- */
const FX = (() => {
  const cv = $('#fx'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, parts = [], raf = 0, last = 0;
  function resize() { dpr = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
  function star(x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = rot + i * Math.PI / 4, rr = i % 2 ? r * 0.38 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = p.kind === 'conf' ? Math.min(1, a * 3) : a;
      ctx.fillStyle = p.c;
      if (p.kind === 'conf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); ctx.restore(); }
      else star(p.x, p.y, p.r * (0.4 + a * 0.6), p.rot);
    }
    ctx.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const GOLD = ['#f4c463', '#fff1c4', '#ffd98a', '#ffffff'];
  const XMAS = ['#c5372c', '#6fe8c4', '#f4c463', '#ffffff', '#1d8a63'];
  resize(); window.addEventListener('resize', resize);
  return {
    burst(x, y, n = 14, { colors = GOLD, speed = 160, g = 220, size = 5, life = 0.9 } = {}) {
      if (reduceMotion()) n = Math.min(n, 4);
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = speed * (0.3 + Math.random()); parts.push({ kind: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.3, g, r: size * (0.5 + Math.random()), rot: Math.random() * 3, vr: (Math.random() - 0.5) * 6, c: colors[i % colors.length], life: life * (0.6 + Math.random() * 0.7), max: life * 1.3 }); }
      if (parts.length > 700) parts.splice(0, parts.length - 700);
      kick();
    },
    dust(x, y) { if (reduceMotion()) return; parts.push({ kind: 'star', x: x + (Math.random() - 0.5) * 6, y, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 30, g: 120, r: 2 + Math.random() * 2.5, rot: Math.random() * 3, vr: 4, c: GOLD[Math.floor(Math.random() * 4)], life: 0.7, max: 0.8 }); kick(); },
    confetti(n = 90) {
      if (reduceMotion()) return;
      for (let i = 0; i < n; i++) parts.push({ kind: 'conf', x: Math.random() * W, y: -20 - Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 80, vy: 90 + Math.random() * 160, g: 60, r: 4 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, c: XMAS[i % XMAS.length], life: 4 + Math.random() * 2, max: 6 });
      kick();
    },
  };
})();

/* ---------- The night scene behind every view ---------- */
const Scene = (() => {
  const cv = $('#sky'), ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, bg = null, fg = null, aur = null, actx = null, strips = [];
  let flakes = [], twinkles = [], shooting = [], smoke = [], poofs = [];
  let sleigh = null, sleighQ = [], nextSleigh = 14, time = 0, last = 0, running = false, frameN = 0;
  let fgShift = 0, fgTarget = 0, dim = 0, dimTarget = 0, lightsOn = true, pointer = { x: -999, y: -999, t: 0 };
  let G = {}; // geometry of tappable things
  let hidden = []; // hidden elves
  let onTap = null;
  const R = rng(2412);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    build(); seedFlakes();
    if (!running) draw(0);
  }

  function hillY(x, base, amp, f, ph) { return base + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.3 + ph * 1.7) * amp * 0.35; }

  function build() {
    const r = rng(77);
    const s = clamp(Math.min(W, H * 1.25) / 560, 0.62, 1.5);
    const groundY = H * (W > 860 ? 0.74 : 0.8);
    // ----- background: sky, stars, moon -----
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    let c = bg.getContext('2d'); c.scale(dpr, dpr);
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#040a20'); sky.addColorStop(0.45, '#0c1c48'); sky.addColorStop(0.8, '#1d3a78'); sky.addColorStop(1, '#3d5fa0');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const nStars = Math.round(W * H / 2600);
    for (let i = 0; i < nStars; i++) { const x = r() * W, y = r() * H * 0.8, rad = r() * r() * 1.5 + 0.3; c.globalAlpha = 0.35 + r() * 0.6; c.fillStyle = r() > 0.85 ? '#ffe9b8' : '#eaf0ff'; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    const mx = W > 860 ? W * 0.8 : W * 0.84, my = W > 860 ? H * 0.17 : H * 0.655, mr = (W > 860 ? 30 : 24) * s;
    const glow = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5.5);
    glow.addColorStop(0, 'rgba(255,244,214,.38)'); glow.addColorStop(0.3, 'rgba(180,200,255,.12)'); glow.addColorStop(1, 'rgba(180,200,255,0)');
    c.fillStyle = glow; c.fillRect(mx - mr * 6, my - mr * 6, mr * 12, mr * 12);
    c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
    c.fillStyle = 'rgba(214,200,160,.5)';
    [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.16], [-0.1, 0.4, 0.12], [0.35, -0.35, 0.09]].forEach(([dx, dy, rr]) => { c.beginPath(); c.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, TAU); c.fill(); });
    twinkles = []; for (let i = 0; i < 26; i++) twinkles.push({ x: r() * W, y: r() * H * 0.62, ph: r() * TAU, sp: 0.8 + r() * 2, r: 1 + r() * 1.6 });

    // ----- aurora buffers -----
    aur = document.createElement('canvas'); aur.width = Math.max(48, Math.round(W / 9)); aur.height = Math.max(48, Math.round(H / 9)); actx = aur.getContext('2d');
    strips = ['111,232,196', '94,214,231', '164,132,255'].map((rgb) => { const sc = document.createElement('canvas'); sc.width = 1; sc.height = 64; const g = sc.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(0.55, `rgba(${rgb},.45)`); gr.addColorStop(0.82, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 64); return sc; });

    // ----- foreground: mountains, hills, trees, post office -----
    fg = document.createElement('canvas'); fg.width = cv.width; fg.height = cv.height;
    c = fg.getContext('2d'); c.scale(dpr, dpr);
    // far mountains
    const peaks = (base, amp, col, snow, seed) => {
      const rr = rng(seed); let x = -40; const pts = [[x, base]];
      while (x < W + 60) { const w = (70 + rr() * 110) * s, h = (0.45 + rr() * 0.55) * amp; pts.push([x + w / 2, base - h]); x += w; pts.push([x, base - rr() * amp * 0.18]); }
      c.fillStyle = col; c.beginPath(); c.moveTo(-40, H); pts.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(W + 60, H); c.fill();
      c.fillStyle = snow;
      for (let i = 1; i < pts.length - 1; i += 2) { const [px, py] = pts[i], l = pts[i - 1], n = pts[i + 1], k = 0.3; c.beginPath(); c.moveTo(px, py); c.lineTo(lerp(px, l[0], k), lerp(py, l[1], k)); c.lineTo(px - 4 * s, lerp(py, l[1], k * 0.6)); c.lineTo(px + 6 * s, lerp(py, n[1], k * 0.9)); c.lineTo(lerp(px, n[0], k), lerp(py, n[1], k)); c.closePath(); c.fill(); }
    };
    peaks(groundY + 6, 150 * s, '#16295f', 'rgba(205,220,255,.5)', 5);
    peaks(groundY + 30, 95 * s, '#1c3470', 'rgba(215,228,255,.42)', 9);
    // back hill
    const hill = (base, amp, f, ph, top, bot) => { const g = c.createLinearGradient(0, base - amp, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, hillY(x, base, amp, f, ph)); c.lineTo(W, H); c.fill(); };
    hill(groundY + 34, 16 * s, 0.006, 1.2, '#a9bcec', '#7f95d2');
    // pines
    const pine = (x, y, h, dark) => {
      c.fillStyle = '#3a2a1c'; c.fillRect(x - h * 0.03, y - h * 0.08, h * 0.06, h * 0.1);
      for (let i = 0; i < 4; i++) { const ty = y - h * 0.08 - i * h * 0.22, w = h * (0.36 - i * 0.07); c.fillStyle = dark ? '#0d3340' : '#12463f'; c.beginPath(); c.moveTo(x, ty - h * 0.36); c.lineTo(x + w, ty); c.lineTo(x - w, ty); c.fill(); c.fillStyle = 'rgba(232,240,255,.85)'; c.beginPath(); c.moveTo(x, ty - h * 0.36); c.lineTo(x + w * 0.42, ty - h * 0.16); c.lineTo(x + w * 0.1, ty - h * 0.2); c.lineTo(x - w * 0.2, ty - h * 0.13); c.lineTo(x - w * 0.46, ty - h * 0.15); c.fill(); }
    };
    const rt = rng(31);
    for (let i = 0; i < Math.round(W / 46); i++) { const x = rt() * W, y = hillY(x, groundY + 34, 16 * s, 0.006, 1.2) + 6; pine(x, y, (50 + rt() * 50) * s, true); }
    // main hill
    const baseY = groundY + 70 * s;
    hill(baseY, 14 * s, 0.004, 0.4, '#e6eeff', '#a8badf');
    // ---- post office ----
    const cx = W > 860 ? W * 0.73 : W * 0.46, cw = 190 * s, ch = 104 * s;
    const cy = hillY(cx, baseY, 14 * s, 0.004, 0.4) + 12 * s; // ground line under cabin
    const x0 = cx - cw / 2, y0 = cy - ch;
    // big pines beside it
    pine(x0 - 46 * s, cy + 6 * s, 150 * s, false); pine(x0 + cw + 58 * s, cy + 10 * s, 120 * s, false); pine(x0 - 100 * s, cy + 16 * s, 96 * s, true);
    // chimney
    const chx = x0 + cw * 0.7, chy = y0 - 62 * s;
    c.fillStyle = '#7b3b2c'; c.fillRect(chx, chy, 24 * s, 60 * s);
    c.fillStyle = '#eef3ff'; c.beginPath(); c.roundRect(chx - 4 * s, chy - 7 * s, 32 * s, 10 * s, 5 * s); c.fill();
    // walls (logs)
    c.fillStyle = '#6b3f24'; c.fillRect(x0, y0, cw, ch);
    c.strokeStyle = 'rgba(40,20,8,.45)'; c.lineWidth = 1.5 * s;
    for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(x0, y0 + i * ch / 7); c.lineTo(x0 + cw, y0 + i * ch / 7); c.stroke(); }
    c.fillStyle = 'rgba(20,10,30,.25)'; c.fillRect(x0, y0, cw, 12 * s);
    // roof
    c.fillStyle = '#8f1f18'; c.beginPath(); c.moveTo(x0 - 20 * s, y0 + 6 * s); c.lineTo(cx, y0 - 74 * s); c.lineTo(x0 + cw + 20 * s, y0 + 6 * s); c.fill();
    { const eL = [x0 - 24 * s, y0 + 6 * s], eR = [x0 + cw + 24 * s, y0 + 6 * s], tp = [cx, y0 - 56 * s];
      const inner = (u) => (u < 0.5 ? [lerp(eR[0] - 8 * s, tp[0], u * 2), lerp(eR[1] + 3 * s, tp[1], u * 2)] : [lerp(tp[0], eL[0] + 8 * s, (u - 0.5) * 2), lerp(tp[1], eL[1] + 3 * s, (u - 0.5) * 2)]);
      c.fillStyle = '#f4f7ff'; c.beginPath(); c.moveTo(eL[0], eL[1]); c.quadraticCurveTo(cx - cw * 0.2, y0 - 60 * s, cx, y0 - 86 * s); c.quadraticCurveTo(cx + cw * 0.2, y0 - 60 * s, eR[0], eR[1]);
      for (let i = 1; i <= 10; i++) { const m = inner((i - 0.5) / 10), e = inner(i / 10); c.quadraticCurveTo(m[0], m[1] + 10 * s, e[0], e[1]); }
      c.closePath(); c.fill(); }
    // door
    const dw = 34 * s, dh = 60 * s, dx = cx - dw / 2, dy = cy - dh;
    c.fillStyle = '#b22a22'; c.beginPath(); c.roundRect(dx, dy, dw, dh, [dw / 2, dw / 2, 0, 0]); c.fill();
    c.strokeStyle = '#f4c463'; c.lineWidth = 2 * s; c.stroke();
    c.strokeStyle = '#1d6b4c'; c.lineWidth = 5 * s; c.beginPath(); c.arc(cx, dy + 24 * s, 9 * s, 0, TAU); c.stroke();
    c.fillStyle = '#f4c463'; c.beginPath(); c.arc(cx, dy + 33 * s, 2.5 * s, 0, TAU); c.fill();
    c.fillStyle = '#f4c463'; c.beginPath(); c.arc(dx + dw - 7 * s, dy + dh * 0.62, 2.4 * s, 0, TAU); c.fill();
    // sign
    c.fillStyle = '#f7ecd4'; c.beginPath(); c.roundRect(cx - 26 * s, y0 + 16 * s, 52 * s, 20 * s, 4 * s); c.fill();
    c.fillStyle = '#8f1f18'; c.font = `700 ${13 * s}px Fraunces, Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('POST', cx, y0 + 26.5 * s);
    // window frames (glow is drawn live)
    const wins = [[x0 + 18 * s, y0 + 28 * s, 42 * s, 40 * s], [x0 + cw - 60 * s, y0 + 28 * s, 42 * s, 40 * s]];
    wins.forEach(([wx, wy, ww, wh]) => { c.fillStyle = '#3a2412'; c.fillRect(wx - 4 * s, wy - 4 * s, ww + 8 * s, wh + 8 * s); c.fillStyle = '#f4f7ff'; c.beginPath(); c.roundRect(wx - 6 * s, wy + wh + 2 * s, ww + 12 * s, 7 * s, 3 * s); c.fill(); });
    // mailbox on a candy-striped pole
    const mbx = Math.min(x0 + cw + 96 * s, W - 34 * s), mby = hillY(mbx, baseY, 14 * s, 0.004, 0.4) + 14 * s;
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f4f7ff' : '#c5372c'; c.fillRect(mbx - 4 * s, mby - (i + 1) * 9 * s, 8 * s, 9 * s); }
    c.fillStyle = '#c5372c'; c.beginPath(); c.roundRect(mbx - 24 * s, mby - 104 * s, 48 * s, 32 * s, [16 * s, 16 * s, 3 * s, 3 * s]); c.fill();
    c.fillStyle = '#8f1f18'; c.fillRect(mbx - 14 * s, mby - 90 * s, 28 * s, 4 * s);
    c.fillStyle = '#f4f7ff'; c.beginPath(); c.roundRect(mbx - 26 * s, mby - 109 * s, 52 * s, 9 * s, 5 * s); c.fill();
    // front snow bank
    hill(baseY + 44 * s, 10 * s, 0.009, 2.2, '#ffffff', '#c9d6f2');
    G = { s, groundY, moon: { x: mx, y: my, r: mr }, cabin: { x0, y0, cw, ch, cx, cy }, wins, chim: { x: chx + 12 * s, y: chy - 8 * s }, mailbox: { x: mbx, y: mby - 88 * s, r: 34 * s, flagX: mbx + 24 * s, flagY: mby - 92 * s }, door: { x: dx, y: dy, w: dw, h: dh }, roofL: [x0 - 18 * s, y0 + 8 * s], roofR: [x0 + cw + 18 * s, y0 + 8 * s], roofTop: [cx, y0 - 76 * s] };
    // hidden elves peek from fixed spots
    hidden = [
      { id: 'roof', x: x0 + cw * 0.22, y: y0 - 30 * s, up: 0 },
      { id: 'tree', x: x0 - 46 * s, y: cy - 112 * s, up: 0 },
      { id: 'bank', x: clamp(cx - cw * 1.1, 30, W - 30), y: baseY + 40 * s, up: 0 },
      { id: 'chimney', x: chx + 12 * s, y: chy - 6 * s, up: 0 },
      { id: 'mailbox', x: mbx, y: mby - 108 * s, up: 0 },
    ];
  }

  function seedFlakes() {
    const n = clamp(Math.round(W * H / 8000), 40, 170);
    flakes = [];
    for (let i = 0; i < n; i++) flakes.push(newFlake(true));
  }
  function newFlake(any) { const z = Math.random(); return { x: Math.random() * W, y: any ? Math.random() * H : -10, z, r: 0.8 + z * 2.6, vy: 18 + z * 46, ph: Math.random() * TAU, vx: 0 }; }

  function drawAurora(t) {
    const w = aur.width, h = aur.height;
    actx.clearRect(0, 0, w, h); actx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      for (let x = 0; x < w; x += 1) {
        const u = x / w;
        const by = h * (0.34 + k * 0.1) + Math.sin(u * 7 + t * 0.22 + k * 2.1) * h * 0.07 + Math.sin(u * 2.3 - t * 0.11 + k) * h * 0.09;
        const hh = h * (0.24 + 0.1 * Math.sin(u * 11 + t * 0.4 + k * 1.3));
        const a = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(u * 17 - t * 0.6 + k * 2)) * (0.6 + 0.4 * Math.sin(u * 3 + t * 0.17 + k));
        actx.globalAlpha = a * (k === 2 ? 0.6 : 1);
        actx.drawImage(strips[k], x, by - hh, 1, hh);
      }
    }
    actx.globalAlpha = 1;
  }

  function elfHat(c, x, y, up, s) { // little peeking elf: hat, ears, eyes
    if (up <= 0.01) return;
    const h = 30 * s * up;
    c.save(); c.translate(x, y); c.beginPath(); c.rect(-30 * s, -44 * s, 60 * s, 44 * s); c.clip(); c.translate(0, 30 * s - h);
    c.fillStyle = '#f2c9a0'; c.beginPath(); c.ellipse(0, -8 * s, 11 * s, 10 * s, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(-10 * s, -9 * s); c.lineTo(-19 * s, -15 * s); c.lineTo(-9 * s, -3 * s); c.fill(); c.beginPath(); c.moveTo(10 * s, -9 * s); c.lineTo(19 * s, -15 * s); c.lineTo(9 * s, -3 * s); c.fill();
    c.fillStyle = '#1d8a63'; c.beginPath(); c.moveTo(-12 * s, -13 * s); c.quadraticCurveTo(-2 * s, -40 * s, 13 * s, -34 * s); c.quadraticCurveTo(6 * s, -26 * s, 12 * s, -13 * s); c.fill();
    c.fillStyle = '#c5372c'; c.fillRect(-13 * s, -16 * s, 26 * s, 4.5 * s);
    c.fillStyle = '#f4c463'; c.beginPath(); c.arc(13.5 * s, -34 * s, 3 * s, 0, TAU); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(-4 * s, -8 * s, 1.5 * s, 0, TAU); c.arc(4 * s, -8 * s, 1.5 * s, 0, TAU); c.fill();
    c.restore();
  }

  function drawSleigh(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#0b1230';
    for (let i = 0; i < 3; i++) { const ox = 34 + i * 20, b = Math.sin(time * 9 + i) * 1.5; c.beginPath(); c.ellipse(ox, b, 7, 3, -0.1, 0, TAU); c.fill(); c.fillRect(ox + 5, b - 6, 2, 6); c.beginPath(); c.arc(ox + 7, b - 6, 2.2, 0, TAU); c.fill(); c.fillRect(ox - 5, b + 1, 1.5, 6); c.fillRect(ox + 3, b + 1, 1.5, 6); c.fillRect(ox + 6, b - 11, 1, 4); c.fillRect(ox + 8, b - 11, 1, 4); }
    c.beginPath(); c.moveTo(-6, -7); c.quadraticCurveTo(-8, 5, 4, 5); c.lineTo(20, 5); c.lineTo(22, -2); c.lineTo(8, -2); c.lineTo(6, -7); c.fill();
    c.beginPath(); c.arc(8, -8, 4.5, 0, TAU); c.fill(); c.beginPath(); c.moveTo(4, -11); c.lineTo(9, -18); c.lineTo(12, -11); c.fill();
    c.fillRect(-8, 8, 30, 1.5); c.fillRect(22, 0, 14, 1);
    c.fillStyle = '#ff5a4a'; c.beginPath(); c.arc(34 + 40 + 9, Math.sin(time * 9 + 2) * 1.5 - 6, 1.6, 0, TAU); c.fill();
    c.restore();
  }

  function draw(dt) {
    const c = ctx; frameN++;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.drawImage(bg, 0, 0, W, H);
    // aurora
    if (!reduceMotion() ? frameN % 2 === 0 : frameN < 3) drawAurora(time);
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.9; c.imageSmoothingEnabled = true; c.drawImage(aur, 0, -H * 0.12, W, H); c.restore();
    // twinkles
    c.fillStyle = '#fff';
    for (const tw of twinkles) { const a = 0.5 + 0.5 * Math.sin(time * tw.sp + tw.ph); c.globalAlpha = a * 0.9; const rr = tw.r * (0.6 + a); c.fillRect(tw.x - rr * 2, tw.y - 0.4, rr * 4, 0.8); c.fillRect(tw.x - 0.4, tw.y - rr * 2, 0.8, rr * 4); }
    c.globalAlpha = 1;
    // shooting stars
    for (let i = shooting.length - 1; i >= 0; i--) { const sh = shooting[i]; sh.t += dt; if (sh.t < 0) continue; const p = sh.t / sh.d; if (p >= 1) { shooting.splice(i, 1); continue; } const x = sh.x + sh.vx * sh.t, y = sh.y + sh.vy * sh.t; const g = c.createLinearGradient(x, y, x - sh.vx * 0.18, y - sh.vy * 0.18); g.addColorStop(0, `rgba(255,248,220,${1 - p})`); g.addColorStop(1, 'rgba(255,248,220,0)'); c.strokeStyle = g; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - sh.vx * 0.18, y - sh.vy * 0.18); c.stroke(); }
    // sleigh across the moon
    if (sleigh) {
      sleigh.t += dt; const p = sleigh.t / sleigh.d;
      if (p >= 1) { sleigh = sleighQ.shift() || null; if (sleigh) sleigh.t = 0; }
      else { const x = lerp(-120, W + 140, p), y = G.moon.y + Math.sin(p * Math.PI) * -26 * G.s + (sleigh.y0 || 0); drawSleigh(c, x, y, (sleigh.scale || 1.15) * G.s); if (frameN % 3 === 0) FX.dust(x - 10, y + 4); }
    }
    // foreground slides down on inner views
    const off = fgShift * (H - G.roofTop[1] + 30);
    c.drawImage(fg, 0, off, W, H);
    c.save(); c.translate(0, off);
    const s = G.s;
    // window glow
    const fl = lightsOn ? 0.82 + 0.1 * Math.sin(time * 7.3) + 0.08 * Math.sin(time * 13.1) : 0.08;
    for (const [wx, wy, ww, wh] of G.wins) {
      const g = c.createRadialGradient(wx + ww / 2, wy + wh / 2, 2, wx + ww / 2, wy + wh / 2, ww * 1.9);
      g.addColorStop(0, `rgba(255,205,110,${0.42 * fl})`); g.addColorStop(1, 'rgba(255,205,110,0)');
      c.fillStyle = g; c.fillRect(wx - ww * 1.5, wy - wh * 1.5, ww * 4, wh * 4);
      c.fillStyle = lightsOn ? `rgba(255,${200 + fl * 30},${110 + fl * 40},1)` : '#243356'; c.fillRect(wx, wy, ww, wh);
      c.fillStyle = '#3a2412'; c.fillRect(wx + ww / 2 - 1.5 * s, wy, 3 * s, wh); c.fillRect(wx, wy + wh / 2 - 1.5 * s, ww, 3 * s);
    }
    // string lights along the roof edge
    const cols = ['#ff5a4a', '#ffd166', '#6fe8c4', '#7fb2ff'];
    for (let i = 0; i <= 12; i++) { const u = i / 12; const a = u < 0.5 ? [G.roofL, G.roofTop, u * 2] : [G.roofTop, G.roofR, (u - 0.5) * 2]; const x = lerp(a[0][0], a[1][0], a[2]), y = lerp(a[0][1], a[1][1], a[2]) + 7 * s; const on = lightsOn && Math.sin(time * 2.2 + i * 1.7) > -0.5; c.globalAlpha = on ? 1 : 0.25; c.fillStyle = cols[i % 4]; c.beginPath(); c.arc(x, y, 3.1 * s, 0, TAU); c.fill(); if (on) { c.globalAlpha = 0.22; c.beginPath(); c.arc(x, y, 8 * s, 0, TAU); c.fill(); } }
    c.globalAlpha = 1;
    // mailbox flag (up when there is unread mail)
    const fu = G.flagUp ? 1 : 0; G.flagA = lerp(G.flagA || 0, fu, 0.12);
    c.save(); c.translate(G.mailbox.flagX, G.mailbox.flagY); c.rotate(-G.flagA * Math.PI / 2 + Math.sin(time * 6) * 0.05 * G.flagA); c.fillStyle = '#f4c463'; c.fillRect(-1.5 * s, -2 * s, 22 * s, 4 * s); c.fillRect(12 * s, -11 * s, 11 * s, 10 * s); c.restore();
    // smoke
    if (!reduceMotion() && fgTarget === 0 && Math.random() < dt * 5) smoke.push({ x: G.chim.x, y: G.chim.y, r: 5 * s, a: 0.4, vx: 6 + Math.random() * 8, vy: -16 - Math.random() * 8 });
    for (let i = smoke.length - 1; i >= 0; i--) { const p = smoke[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 7 * s * dt; p.a -= 0.11 * dt; if (p.a <= 0) { smoke.splice(i, 1); continue; } c.fillStyle = `rgba(222,230,250,${p.a})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    // hidden elves
    for (const e of hidden) { e.up = lerp(e.up, e.target || 0, 0.14); elfHat(c, e.x, e.y, e.up, s); }
    c.restore();
    // snow poofs
    for (let i = poofs.length - 1; i >= 0; i--) { const p = poofs[i]; p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) { poofs.splice(i, 1); continue; } c.globalAlpha = clamp(p.life * 2, 0, 1); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    // falling snow
    c.fillStyle = '#fff';
    const still = reduceMotion();
    for (const f of flakes) {
      if (!still) {
        const dx = f.x - pointer.x, dy = f.y - pointer.y, d2 = dx * dx + dy * dy;
        if (d2 < 9000 && time - pointer.t < 0.4) { const k = (1 - d2 / 9000) * 380 * dt; const d = Math.sqrt(d2) || 1; f.vx += dx / d * k; f.y += dy / d * k * 0.5; }
        f.vx *= 0.96;
        f.x += (Math.sin(time * 0.7 + f.ph) * 9 * f.z + 5 + f.vx) * dt; f.y += f.vy * dt;
        if (f.y > H + 6) { Object.assign(f, newFlake(false)); } if (f.x > W + 6) f.x = -5; if (f.x < -6) f.x = W + 5;
      }
      c.globalAlpha = 0.35 + f.z * 0.6; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    if (dim > 0.01) { c.fillStyle = `rgba(6,12,34,${dim})`; c.fillRect(0, 0, W, H); }
  }

  function loop(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; time += dt;
    fgShift = lerp(fgShift, fgTarget, 0.06); dim = lerp(dim, dimTarget, 0.06);
    nextSleigh -= dt; if (nextSleigh <= 0 && !sleigh && fgTarget === 0 && !reduceMotion()) { sleigh = { t: 0, d: 9 }; nextSleigh = 40 + Math.random() * 30; }
    draw(dt);
    requestAnimationFrame(loop);
  }
  function start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
  function stop() { running = false; }

  function tap(x, y) {
    const off = fgShift * (H - G.roofTop[1] + 30), yy = y - off, s = G.s;
    const near = (p, r) => Math.hypot(x - p.x, yy - p.y) < r;
    if (fgTarget === 0) {
      for (const e of hidden) if (e.target && Math.hypot(x - e.x, yy - (e.y - 16 * s)) < 34 * s) { e.target = 0; e.found = true; return onTap && onTap('elf', { id: e.id, x, y }); }
      if (near(G.mailbox, G.mailbox.r * 1.2)) return onTap && onTap('mailbox', { x, y });
      for (const [wx, wy, ww, wh] of G.wins) if (x > wx - 8 && x < wx + ww + 8 && yy > wy - 8 && yy < wy + wh + 8) { lightsOn = !lightsOn; return onTap && onTap('window', { x, y }); }
      if (x > G.door.x - 6 && x < G.door.x + G.door.w + 6 && yy > G.door.y && yy < G.door.y + G.door.h) return onTap && onTap('door', { x, y });
      if (near(G.chim, 30 * s)) { for (let i = 0; i < 7; i++) smoke.push({ x: G.chim.x + (Math.random() - 0.5) * 10, y: G.chim.y, r: 7 * s, a: 0.55, vx: (Math.random() - 0.3) * 30, vy: -30 - Math.random() * 30 }); return onTap && onTap('chimney', { x, y }); }
    }
    if (Math.hypot(x - G.moon.x, y - G.moon.y) < G.moon.r * 1.8) { if (!sleigh) sleigh = { t: 0, d: 7 }; return onTap && onTap('moon', { x, y }); }
    if (y < G.groundY + off - 30) {
      const dir = x < W / 2 ? 1 : -1; shooting.push({ x, y, vx: dir * (380 + Math.random() * 200), vy: 140 + Math.random() * 90, t: 0, d: 0.9 });
      return onTap && onTap('sky', { x, y });
    }
    for (let i = 0; i < 16; i++) poofs.push({ x, y, vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 200, r: 1.5 + Math.random() * 3.5, life: 0.5 + Math.random() * 0.4 });
    return onTap && onTap('snow', { x, y });
  }

  window.addEventListener('resize', () => { clearTimeout(resize._t); resize._t = setTimeout(resize, 120); });
  window.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = time; }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { build(); });

  return {
    init() { resize(); start(); },
    setMode(home) { fgTarget = home ? 0 : 1; dimTarget = home ? 0 : 0.34; },
    set onTap(f) { onTap = f; },
    tap,
    setFlag(up) { G.flagUp = up; },
    showElf(id) { const e = hidden.find((h) => h.id === id); if (e && !e.found) { e.target = 1; setTimeout(() => { if (!e.found) e.target = 0; }, 5200); } },
    elfIds() { return hidden.map((h) => h.id); },
    markFound(ids) { hidden.forEach((h) => { if (ids.includes(h.id)) h.found = true; }); },
    flySleigh(opts = {}) {
      const job = { t: 0, d: opts.d || 6, y0: opts.y0 || 0, scale: opts.scale || 1.15 };
      if (!sleigh) sleigh = job; else sleighQ.push(job);
      if (sleighQ.length > 4) sleighQ.splice(0, sleighQ.length - 4);
    },
    parade() {
      this.flySleigh({ d: 4.5, y0: -8, scale: 1.35 });
      this.flySleigh({ d: 5.4, y0: 78, scale: 1.05 });
      this.flySleigh({ d: 6.2, y0: 150, scale: 0.9 });
      this.shoot(5);
    },
    shoot(n = 3) { for (let i = 0; i < n; i++) shooting.push({ x: Math.random() * W * 0.7, y: Math.random() * H * 0.3, vx: 420 + Math.random() * 200, vy: 150 + Math.random() * 80, t: -i * 0.25, d: 0.9 }); },
    get size() { return { W, H }; },
  };
})();
