// Draws the 3shul Chiropractor badge as a vector, matched to the sign in his clinic
// (dark disc, two gold rings, gold rays, silver wings, gold caduceus, arched gold lettering).
// Text is real font outlines placed glyph by glyph along the arcs, so it renders the same everywhere.
// Run: node scripts/badge.mjs  ->  public/brand/3shul-badge.svg, public/favicon.svg
import opentype from 'opentype.js';
import fs from 'node:fs';
import path from 'node:path';

const buf = fs.readFileSync('node_modules/@fontsource/montserrat/files/montserrat-latin-800-normal.woff');
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const C = 500;
const rad = (d) => (d * Math.PI) / 180;
const f = (n) => Math.round(n * 10) / 10;

// Place a word along a circle. top=true: reads along the top, letters upright. top=false: along the bottom.
function arcText(text, size, r, top, spacing = 0, sx = 1) {
  const glyphs = font.stringToGlyphs(text);
  const scale = size / font.unitsPerEm;
  const widths = glyphs.map((g, i) => g.advanceWidth * scale * sx + (i < glyphs.length - 1 ? spacing : 0));
  const total = widths.reduce((a, b) => a + b, 0);
  const span = total / r; // radians the word covers
  let out = '';
  let acc = 0;
  glyphs.forEach((g, i) => {
    const mid = acc + (g.advanceWidth * scale * sx) / 2;
    acc += widths[i];
    const t = mid / r - span / 2; // offset from the centre of the arc
    const ang = top ? -Math.PI / 2 + t : Math.PI / 2 - t;
    const x = C + r * Math.cos(ang);
    const y = C + r * Math.sin(ang);
    const rotDeg = top ? (ang * 180) / Math.PI + 90 : (ang * 180) / Math.PI - 90;
    const d = g.getPath(-(g.advanceWidth * scale) / 2, 0, size).toPathData(1);
    out += `<path d="${d}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rotDeg)}) scale(${sx} 1)"/>`;
  });
  return out;
}

// Rays: fine gold lines from the centre, slightly irregular like the sign.
let rays = '';
for (let i = 0; i < 44; i++) {
  const a = (i / 44) * 360 + ((i * 37) % 7) - 3;
  const r1 = 130 + ((i * 53) % 40);
  const r2 = 384;
  rays += `<line x1="${f(C + r1 * Math.cos(rad(a)))}" y1="${f(C + r1 * Math.sin(rad(a)))}" x2="${f(C + r2 * Math.cos(rad(a)))}" y2="${f(C + r2 * Math.sin(rad(a)))}"/>`;
}

// A feather: a long leaf with a rounded tip, drawn pointing along +x from the origin, then rotated into place.
function feather(len, w) {
  return `M0 ${-w * 0.45} C${len * 0.35} ${-w * 0.62} ${len * 0.8} ${-w * 0.55} ${len} ${-w * 0.08} C${len * 1.02} ${w * 0.12} ${len * 0.82} ${w * 0.5} ${len * 0.35} ${w * 0.5} C${len * 0.15} ${w * 0.5} 0 ${w * 0.4} 0 ${w * 0.4} Z`;
}

// Silver wings: three tiers fanning from the root, tips sweeping slightly up.
function wing(side) {
  const s = side; // 1 right, -1 left
  const rootX = C + s * 34;
  const rootY = 462;
  const tiers = [
    { n: 10, from: -24, to: 34, len0: 362, len1: 226, w: 40, fill: 'url(#silverB)' },
    { n: 9, from: -18, to: 28, len0: 262, len1: 164, w: 36, fill: 'url(#silver)' },
    { n: 7, from: -12, to: 22, len0: 166, len1: 104, w: 32, fill: 'url(#silver)' },
  ];
  let g = '';
  tiers.forEach((t) => {
    for (let i = t.n - 1; i >= 0; i--) {
      const k = i / (t.n - 1);
      const a = t.from + (t.to - t.from) * k;
      const len = t.len0 + (t.len1 - t.len0) * k;
      const ang = s === 1 ? a : 180 - a;
      g += `<path d="${feather(len, t.w)}" transform="translate(${rootX} ${rootY + k * 30}) rotate(${f(ang)})" fill="${t.fill}"/>`;
    }
  });
  return g;
}

// Small gold wings at the top of the staff, curled upward, as on a classic caduceus.
function goldWing(side) {
  const s = side;
  let g = '';
  const rows = [
    { n: 9, from: -30, to: 22, len0: 172, len1: 100, w: 26, y: 458 },
    { n: 7, from: -24, to: 18, len0: 116, len1: 72, w: 24, y: 466 },
  ];
  rows.forEach((t) => {
    for (let i = t.n - 1; i >= 0; i--) {
      const k = i / (t.n - 1);
      const a = t.from + (t.to - t.from) * k;
      const len = t.len0 + (t.len1 - t.len0) * k;
      const ang = s === 1 ? a : 180 - a;
      g += `<path d="${feather(len, t.w)}" transform="translate(${C + s * 14} ${t.y + k * 26}) rotate(${f(ang)})" fill="url(#gold)" stroke="#6b4416" stroke-width="2"/>`;
    }
  });
  return g;
}

// Two snakes twisting down the staff, heads facing each other below the gold wings.
function snake(side) {
  const s = side;
  const pts = [];
  for (let y = 600; y <= 930; y += 6) {
    const amp = 58 - ((y - 600) / 330) * 30;
    pts.push([C + s * amp * Math.cos(((y - 600) / 82) * Math.PI), y]);
  }
  let d = `M${f(C + s * 30)} 596 C${f(C + s * 64)} 574 ${f(C + s * 66)} 552 ${f(C + s * 40)} 548 `;
  d += `C${f(C + s * 22)} 546 ${f(C + s * 30)} 584 ${f(pts[0][0])} ${pts[0][1]} `;
  d += pts.slice(1).map((p) => `L${f(p[0])} ${p[1]}`).join(' ');
  const head = `<ellipse cx="${f(C + s * 30)}" cy="${f(556)}" rx="17" ry="12" transform="rotate(${s * -24} ${f(C + s * 30)} 556)" fill="url(#gold)" stroke="#6b4416" stroke-width="3"/>`;
  return `<path d="${d}" fill="none" stroke="#6b4416" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="url(#goldH)" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>${head}`;
}

let beads = '';
for (let y = 392; y <= 900; y += 22) beads += `<rect x="${C - 15}" y="${y}" width="30" height="7" rx="3.5" />`;

const svg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="${size}" height="${size}" role="img" aria-label="3shul Chiropractor">
<defs>
  <radialGradient id="disc" cx="50%" cy="40%" r="62%"><stop offset="0" stop-color="#4a413b"/><stop offset="0.7" stop-color="#352e29"/><stop offset="1" stop-color="#26211d"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d48c"/><stop offset="0.45" stop-color="#d9a24f"/><stop offset="1" stop-color="#9a6526"/></linearGradient>
  <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a86d2a"/><stop offset="0.5" stop-color="#f1c779"/><stop offset="1" stop-color="#a86d2a"/></linearGradient>
  <linearGradient id="silver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1eef3"/><stop offset="1" stop-color="#b6afbd"/></linearGradient>
  <linearGradient id="silverB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcd7e0"/><stop offset="1" stop-color="#9d96a6"/></linearGradient>
  <filter id="lift" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity="0.45"/></filter>
</defs>
<circle cx="${C}" cy="${C}" r="496" fill="url(#disc)"/>
<circle cx="${C}" cy="${C}" r="462" fill="none" stroke="url(#gold)" stroke-width="13"/>
<circle cx="${C}" cy="${C}" r="398" fill="none" stroke="url(#gold)" stroke-width="22"/>
<g stroke="#d6a457" stroke-width="3" stroke-linecap="round" opacity="0.6">${rays}</g>
<g filter="url(#lift)">
  <g stroke="#6e6775" stroke-width="2">${wing(1)}${wing(-1)}</g>
  ${goldWing(1)}${goldWing(-1)}
  <rect x="${C - 12}" y="352" width="24" height="560" rx="10" fill="url(#goldH)" stroke="#6b4416" stroke-width="3"/>
  <g fill="#f3cf86" stroke="#6b4416" stroke-width="2">${beads}</g>
  <rect x="${C - 21}" y="350" width="42" height="18" rx="6" fill="url(#gold)" stroke="#6b4416" stroke-width="3"/>
  <circle cx="${C}" cy="322" r="28" fill="url(#gold)" stroke="#6b4416" stroke-width="3"/>
  ${snake(1)}${snake(-1)}
</g>
<g fill="url(#gold)" stroke="#3a2a17" stroke-width="5" paint-order="stroke" filter="url(#lift)">
  ${arcText('3shul', 180, 216, true, 0, 0.8)}
  ${arcText('CHIROPRACTOR', 128, 474, false, 8, 0.84)}
</g>
</svg>
`;

fs.mkdirSync('public/brand', { recursive: true });
fs.writeFileSync('public/brand/3shul-badge.svg', svg(1000));
console.log('wrote public/brand/3shul-badge.svg', fs.statSync('public/brand/3shul-badge.svg').size, 'bytes');
