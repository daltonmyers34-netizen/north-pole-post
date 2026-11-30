// Tiny PNG writer for the favicon-sized icons and the link-preview image.
const zlib = require('zlib');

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
function png(w, h, paint) {
  const stride = w * 4 + 1;
  const raw = Buffer.alloc(stride * h);
  const px = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const o = y * stride + 1 + x * 4;
    raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
  };
  paint(px, w, h);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
function starPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}
function inside(x, y, pts) {
  let on = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1) + xi) on = !on;
  }
  return on;
}
function fillStar(px, cx, cy, r) {
  const pts = starPoints(cx, cy, r);
  const x0 = Math.floor(cx - r), x1 = Math.ceil(cx + r), y0 = Math.floor(cy - r), y1 = Math.ceil(cy + r);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x, y, pts)) px(x, y, 244, 196, 99, 255);
}
function disc(px, cx, cy, r, rgb, w, h) {
  const r2 = r * r;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r2) px(x, y, rgb[0], rgb[1], rgb[2], rgb[3] == null ? 255 : rgb[3]);
    }
  }
}
function icon(size) {
  return png(size, size, (px, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px(x, y, 10, 21, 51, 255);
    disc(px, w / 2, h / 2, w * 0.46, [20, 40, 90], w, h);
    fillStar(px, w / 2, h / 2, w * 0.28);
    disc(px, w * 0.72, h * 0.28, w * 0.035, [197, 55, 44], w, h);
  });
}
function og() {
  const w = 1200, h = 630;
  return png(w, h, (px) => {
    for (let y = 0; y < h; y++) {
      const t = y / h;
      const r = 8 + t * 6, g = 16 + t * 18, b = 42 + t * 30;
      for (let x = 0; x < w; x++) px(x, y, r, g, b, 255);
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 97) % w, y = (i * 53) % Math.floor(h * 0.55);
      disc(px, x, y, 2, [255, 255, 255], w, h);
    }
    disc(px, 860, 150, 70, [238, 243, 255], w, h);
    fillStar(px, 430, 300, 150);
    disc(px, 250, 430, 46, [197, 55, 44], w, h);
  });
}
module.exports = { icon, og };
