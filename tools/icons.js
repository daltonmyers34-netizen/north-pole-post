// Festive quill icons and favicon.ico. Painted with signed-distance
// shapes, then supersampled so 16px stays crisp and 512px stays smooth.
const zlib = require('zlib');

const RED = [197, 55, 44];
const RED_DEEP = [143, 31, 24];
const CREAM = [255, 248, 230];
const GOLD = [244, 196, 99];
const GOLD_DIM = [216, 164, 70];

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function pngFromRgba(w, h, rgba) {
  const stride = w * 4 + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

function sdCircle(x, y, cx, cy, r) {
  return Math.hypot(x - cx, y - cy) - r;
}
function sdTaper(x, y, ax, ay, bx, by, ra, rb) {
  const ex = bx - ax, ey = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
  return Math.hypot(x - ax - ex * t, y - ay - ey * t) - (ra + (rb - ra) * t);
}
function sdCapsule(x, y, ax, ay, bx, by, r) {
  return sdTaper(x, y, ax, ay, bx, by, r, r);
}
function sdEllipse(x, y, cx, cy, rx, ry, ang) {
  const c = Math.cos(-ang), s = Math.sin(-ang);
  const dx = x - cx, dy = y - cy;
  const u = dx * c - dy * s, v = dx * s + dy * c;
  const k = Math.hypot(u / rx, v / ry);
  return (k - 1) * Math.min(rx, ry);
}
function sdTriangle(x, y, a, b, c) {
  const edge = (p, q, r) => {
    const ex = q[0] - p[0], ey = q[1] - p[1];
    const t = Math.max(0, Math.min(1, ((r[0] - p[0]) * ex + (r[1] - p[1]) * ey) / (ex * ex + ey * ey || 1)));
    return [r[0] - p[0] - ex * t, r[1] - p[1] - ey * t];
  };
  const e0 = edge(a, b, [x, y]), e1 = edge(b, c, [x, y]), e2 = edge(c, a, [x, y]);
  const d = Math.sqrt(Math.min(
    e0[0] * e0[0] + e0[1] * e0[1],
    e1[0] * e1[0] + e1[1] * e1[1],
    e2[0] * e2[0] + e2[1] * e2[1]
  ));
  const s1 = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const s2 = (c[0] - b[0]) * (y - b[1]) - (c[1] - b[1]) * (x - b[0]);
  const s3 = (a[0] - c[0]) * (y - c[1]) - (a[1] - c[1]) * (x - c[0]);
  const inside = (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0);
  return inside ? -d : d;
}
function mix(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function paintPixel(rgba, i, r, g, b, a) {
  const ia = a / 255, oa = rgba[i + 3] / 255;
  const outA = ia + oa * (1 - ia);
  if (outA <= 0) return;
  rgba[i] = Math.round((r * ia + rgba[i] * oa * (1 - ia)) / outA);
  rgba[i + 1] = Math.round((g * ia + rgba[i + 1] * oa * (1 - ia)) / outA);
  rgba[i + 2] = Math.round((b * ia + rgba[i + 2] * oa * (1 - ia)) / outA);
  rgba[i + 3] = Math.round(outA * 255);
}

function renderQuill(size) {
  const ss = size <= 24 ? 5 : size <= 64 ? 4 : 3;
  const W = size * ss;
  const buf = Buffer.alloc(W * W * 4);
  const ring = size >= 40;
  const fat = size <= 24 ? 1.15 : 1;

  // Nib at lower left, feather at upper right, in the maskable safe zone.
  const nib = [0.30, 0.78];
  const shaftJoin = [0.50, 0.49];
  const featBase = [0.47, 0.52];
  const featTip = [0.74, 0.20];
  const featMid = [(featBase[0] + featTip[0]) / 2, (featBase[1] + featTip[1]) / 2];
  const featAng = Math.atan2(featTip[1] - featBase[1], featTip[0] - featBase[0]);
  const sdx = shaftJoin[0] - nib[0], sdy = shaftJoin[1] - nib[1];
  const sl = Math.hypot(sdx, sdy) || 1;
  const su = sdx / sl, sv = sdy / sl;
  const px = -sv, py = su;
  const tip = [nib[0] - su * 0.10, nib[1] - sv * 0.10];
  const nL = [nib[0] + px * 0.036, nib[1] + py * 0.036];
  const nR = [nib[0] - px * 0.036, nib[1] - py * 0.036];

  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W;
      const v = (y + 0.5) / W;
      const rad = Math.hypot(u - 0.5, v - 0.5);
      const vig = clamp(rad * 1.15, 0, 1);
      const i = (y * W + x) * 4;
      buf[i] = Math.round(mix(RED[0], RED_DEEP[0], vig * 0.45));
      buf[i + 1] = Math.round(mix(RED[1], RED_DEEP[1], vig * 0.45));
      buf[i + 2] = Math.round(mix(RED[2], RED_DEEP[2], vig * 0.45));
      buf[i + 3] = 255;

      if (ring) {
        const dRing = Math.abs(sdCircle(u, v, 0.5, 0.5, 0.42)) - 0.022;
        if (dRing <= 0) {
          const aa = clamp(0.5 - dRing * W, 0, 1);
          paintPixel(buf, i, GOLD[0], GOLD[1], GOLD[2], aa * 255);
        }
      }

      const dFeather = sdEllipse(u, v, featMid[0], featMid[1], 0.30 * fat, 0.108 * fat, featAng);
      const dPoint = sdTaper(u, v, featMid[0], featMid[1], featTip[0] + 0.02 * su, featTip[1] + 0.02 * sv, 0.09 * fat, 0.012 * fat);
      const dShaft = sdTaper(u, v, nib[0], nib[1], shaftJoin[0], shaftJoin[1], 0.028 * fat, 0.044 * fat);
      const dNib = sdTriangle(u, v, tip, nL, nR);
      const dNibBody = sdTaper(u, v, nib[0], nib[1], tip[0], tip[1], 0.028 * fat, 0.007);
      const d = Math.min(dFeather, dPoint, dShaft, dNib, dNibBody);

      if (d <= 0) {
        const aa = clamp(0.5 - d * W, 0, 1);
        const across = (u - featMid[0]) * -Math.sin(featAng) + (v - featMid[1]) * Math.cos(featAng);
        const hi = clamp(0.55 - across * 6, 0, 1) * 0.2;
        paintPixel(buf, i, mix(CREAM[0], GOLD[0], hi), mix(CREAM[1], GOLD[1], hi), mix(CREAM[2], GOLD[2], hi), aa * 255);
      }

      // Gold rachis, and at larger sizes a few thin barb strokes (drawn, not cut).
      if (size >= 32 && d <= 0.012) {
        const dVein = sdTaper(u, v, shaftJoin[0], shaftJoin[1], featTip[0] - 0.02, featTip[1] + 0.02, 0.011, 0.005);
        if (dVein <= 0) {
          const aa = clamp(0.5 - dVein * W, 0, 1) * 0.75;
          paintPixel(buf, i, GOLD_DIM[0], GOLD_DIM[1], GOLD_DIM[2], aa * 255);
        }
        if (size >= 96) {
          const back = featAng + Math.PI * 0.72;
          for (let k = 0; k < 5; k++) {
            const t = 0.22 + k * 0.13;
            const bx = mix(featBase[0], featTip[0], t);
            const by = mix(featBase[1], featTip[1], t);
            const dBarb = Math.abs(sdCapsule(
              u, v, bx, by,
              bx + Math.cos(back) * 0.085, by + Math.sin(back) * 0.085,
              0.0045
            )) - 0.0045;
            if (dBarb <= 0) {
              const aa = clamp(0.5 - dBarb * W, 0, 1) * 0.8;
              paintPixel(buf, i, GOLD_DIM[0], GOLD_DIM[1], GOLD_DIM[2], aa * 255);
            }
          }
        }
      }
    }
  }

  const out = Buffer.alloc(size * size * 4);
  const ss2 = ss * ss;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let oy = 0; oy < ss; oy++) {
        for (let ox = 0; ox < ss; ox++) {
          const i = ((y * ss + oy) * W + (x * ss + ox)) * 4;
          r += buf[i]; g += buf[i + 1]; b += buf[i + 2]; a += buf[i + 3];
        }
      }
      const o = (y * size + x) * 4;
      out[o] = Math.round(r / ss2);
      out[o + 1] = Math.round(g / ss2);
      out[o + 2] = Math.round(b / ss2);
      out[o + 3] = Math.round(a / ss2);
    }
  }
  return out;
}

function icon(size) {
  return pngFromRgba(size, size, renderQuill(size));
}

function ico(sizes) {
  const pngs = sizes.map((s) => ({ size: s, buf: icon(s) }));
  const count = pngs.length;
  const header = Buffer.alloc(6 + 16 * count);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  let offset = 6 + 16 * count;
  const parts = [header];
  pngs.forEach((p, i) => {
    const e = 6 + 16 * i;
    header[e] = p.size >= 256 ? 0 : p.size;
    header[e + 1] = p.size >= 256 ? 0 : p.size;
    header[e + 2] = 0;
    header[e + 3] = 0;
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(p.buf.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += p.buf.length;
    parts.push(p.buf);
  });
  return Buffer.concat(parts);
}

// Fallback share image used only if src/static/og.png is missing.
function og() {
  const w = 1200, h = 630;
  const rgba = Buffer.alloc(w * h * 4);
  const badge = renderQuill(360);
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const br = 8 + t * 8, bg = 16 + t * 22, bb = 42 + t * 36;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const aurora = Math.exp(-(((x - 700) / 500) ** 2)) * Math.exp(-(((y - 40) / 180) ** 2));
      rgba[i] = Math.round(br + aurora * 30);
      rgba[i + 1] = Math.round(bg + aurora * 80);
      rgba[i + 2] = Math.round(bb + aurora * 60);
      rgba[i + 3] = 255;
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = (i * 137 + 40) % w, y = (i * 89 + 20) % Math.floor(h * 0.62);
    const r = i % 7 === 0 ? 2 : 1;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) {
            const o = (yy * w + xx) * 4;
            rgba[o] = 255; rgba[o + 1] = 255; rgba[o + 2] = 255;
          }
        }
      }
    }
  }
  const bx = 150, by = 135;
  for (let y = 0; y < 360; y++) {
    for (let x = 0; x < 360; x++) {
      const s = (y * 360 + x) * 4;
      const o = ((by + y) * w + (bx + x)) * 4;
      rgba[o] = badge[s];
      rgba[o + 1] = badge[s + 1];
      rgba[o + 2] = badge[s + 2];
      rgba[o + 3] = 255;
    }
  }
  return pngFromRgba(w, h, rgba);
}

module.exports = { icon, ico, og, pngFromRgba, renderQuill };
