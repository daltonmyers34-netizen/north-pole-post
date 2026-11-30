// Convert single-stroke SVG fonts into compact polyline JSON for the handwriting engine.
// usage: node fontconv.js <svgFontDir> <Name1,Name2,...> <out.json>
const fs = require('fs');
const path = require('path');
const [, , dir, names, out] = process.argv;

function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

function parsePath(d) {
  // returns array of polylines (flat [x,y,x,y...])
  const toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  const strokes = [];
  let cur = null, i = 0, cmd = null, x = 0, y = 0;
  const num = () => parseFloat(toks[i++]);
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
    if (cmd === 'M') { x = num(); y = num(); cur = [x, y]; strokes.push(cur); cmd = 'L'; }
    else if (cmd === 'L') { x = num(); y = num(); cur.push(x, y); }
    else if (cmd === 'C') {
      const x1 = num(), y1 = num(), x2 = num(), y2 = num(), x3 = num(), y3 = num();
      for (let t = 1; t <= 6; t++) {
        const u = t / 6, v = 1 - u;
        cur.push(v * v * v * x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3,
                 v * v * v * y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3);
      }
      x = x3; y = y3;
    } else if (cmd === 'Z' || cmd === 'z') { if (cur) cur.push(cur[0], cur[1]); }
    else { throw new Error('unsupported cmd ' + cmd); }
  }
  return strokes.map(s => s.map(v => Math.round(v)));
}

const result = {};
for (const name of names.split(',')) {
  const svg = fs.readFileSync(path.join(dir, name + '.svg'), 'utf8');
  const defAdv = +(svg.match(/<font [^>]*horiz-adv-x="([\d.]+)"/) || [0, 400])[1];
  const face = svg.match(/<font-face[\s\S]*?\/>/)[0];
  const attr = (k) => +(face.match(new RegExp(k + '="(-?[\\d.]+)"')) || [0, 0])[1];
  const glyphs = {};
  const re = /<glyph\s+([^>]*?)\/>/g;
  let m;
  while ((m = re.exec(svg))) {
    const a = m[1];
    const u = a.match(/unicode="([^"]*)"/);
    if (!u) continue;
    const ch = decodeEntities(u[1]);
    if ([...ch].length !== 1) continue;
    const cp = ch.codePointAt(0);
    // keep basic latin + latin-1 letters + a few typographic marks
    if (!(cp >= 32 && cp < 127) && !(cp >= 0xA1 && cp <= 0xFF) && ![0x2018, 0x2019, 0x201C, 0x201D, 0x2013, 0x2014, 0x2026].includes(cp)) continue;
    const adv = +(a.match(/horiz-adv-x="([\d.]+)"/) || [0, defAdv])[1];
    const d = a.match(/\sd="([^"]*)"/);
    glyphs[ch] = [Math.round(adv), d ? parsePath(d[1]) : []];
  }
  result[name] = { em: attr('units-per-em') || 1000, x: attr('x-height'), cap: attr('cap-height'), asc: attr('ascent'), g: glyphs };
  console.error(name, Object.keys(glyphs).length, 'glyphs');
}
fs.writeFileSync(out, JSON.stringify(result));
console.error('wrote', out, fs.statSync(out).size, 'bytes');
