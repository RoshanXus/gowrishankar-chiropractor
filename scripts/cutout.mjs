// Cuts the hero model out of her plain wall-and-floor background (no AI service):
// a flood fill from the photo's edges through wall-like and floor-like pixels, stopping at skin, hair and clothing,
// then a soft feathered edge. Output: public/media/hero-cut-{w}.webp (transparent) and a debug preview.
// Run: node scripts/cutout.mjs <hero.jpg>
import sharp from 'sharp';

const src = process.argv[2];
const CROP = { left: 300, top: 0, width: 1500, height: 1350 }; // keeps her centred, drops the wall sockets on the right
const { data, info } = await sharp(src).extract(CROP).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, N = W * H;

const r = (i) => data[i * 3], g = (i) => data[i * 3 + 1], b = (i) => data[i * 3 + 2];
const sat = (i) => { const mx = Math.max(r(i), g(i), b(i)), mn = Math.min(r(i), g(i), b(i)); return mx === 0 ? 0 : (mx - mn) / mx; };
const lum = (i) => 0.299 * r(i) + 0.587 * g(i) + 0.114 * b(i);
const dist = (i, j) => Math.abs(r(i) - r(j)) + Math.abs(g(i) - g(j)) + Math.abs(b(i) - b(j));

// The wall is a cool, neutral grey; skin, hair and the strap are warm or saturated.
const wallLike = (i) => sat(i) < 0.16 && lum(i) > 60 && r(i) - g(i) <= 4 && r(i) - b(i) <= 8;
const floorLike = () => false; // cropped above the floor

const bg = new Uint8Array(N);
const queue = new Int32Array(N);
let head = 0, tail = 0;
const push = (i) => { bg[i] = 1; queue[tail++] = i; };
for (let x = 0; x < W; x++) if (wallLike(x)) push(x); // top edge
for (let y = 0; y < H; y++) {
  for (const x of [0, W - 1]) { const i = y * W + x; if (!bg[i] && (wallLike(i) || floorLike(i))) push(i); }
}
while (head < tail) {
  const i = queue[head++];
  const x = i % W, y = (i / W) | 0;
  const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1];
  for (const j of nb) {
    if (j < 0 || bg[j]) continue;
    const ok = (wallLike(j) && dist(i, j) < 26) || (floorLike(j) && floorLike(i) && dist(i, j) < 40) || (wallLike(i) && floorLike(j) && Math.floor(j / W) >= floorY - 6);
    if (ok) push(j);
  }
}

// Enclosed wall pockets (between her arm and head) never touch the edge: any large wall-like patch is background.
const seen = new Uint8Array(N);
for (let s0 = 0; s0 < N; s0++) {
  if (bg[s0] || seen[s0] || !wallLike(s0)) continue;
  head = 0; tail = 0; queue[tail++] = s0; seen[s0] = 1;
  while (head < tail) {
    const i = queue[head++]; const x = i % W, y = (i / W) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
      if (j >= 0 && !seen[j] && !bg[j] && wallLike(j) && dist(i, j) < 26) { seen[j] = 1; queue[tail++] = j; }
    }
  }
  if (tail > 4000) for (let k = 0; k < tail; k++) bg[queue[k]] = 1;
}

// Keep only the largest solid shape (her): drops the light switch and wall socket.
const comp = new Int32Array(N).fill(-1);
let best = -1, bestSize = 0, id = 0;
for (let s0 = 0; s0 < N; s0++) {
  if (bg[s0] || comp[s0] >= 0) continue;
  head = 0; tail = 0; queue[tail++] = s0; comp[s0] = id;
  while (head < tail) {
    const i = queue[head++]; const x = i % W, y = (i / W) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
      if (j >= 0 && !bg[j] && comp[j] < 0) { comp[j] = id; queue[tail++] = j; }
    }
  }
  if (tail > bestSize) { bestSize = tail; best = id; }
  id++;
}
for (let i = 0; i < N; i++) if (comp[i] !== best) bg[i] = 1;

// Mask: person = 255. Close small holes in the background (stray wall pixels inside hair) by a tiny blur + threshold, then feather.
const mask = Buffer.alloc(N);
for (let i = 0; i < N; i++) mask[i] = bg[i] ? 0 : 255;
const cleaned = await sharp(mask, { raw: { width: W, height: H, channels: 1 } }).blur(1.2).threshold(128).blur(1.6).extractChannel(0).raw().toBuffer();

// Warm grade like the other photos, then attach the alpha.
const graded = await sharp(data, { raw: { width: W, height: H, channels: 3 } }).modulate({ saturation: 0.86, brightness: 1.03 }).raw().toBuffer();
const rgba = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  rgba[i * 4] = graded[i * 3]; rgba[i * 4 + 1] = graded[i * 3 + 1]; rgba[i * 4 + 2] = graded[i * 3 + 2]; rgba[i * 4 + 3] = cleaned[i];
}
const cut = sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 });
const trimmed = await cut.png().toBuffer({ resolveWithObject: true });
const meta = await sharp(trimmed.data).metadata();
console.log('cut-out size', meta.width, 'x', meta.height);
for (const w of [500, 700, 900, 1100, 1378]) {
  await sharp(trimmed.data).resize(w).webp({ quality: 80, alphaQuality: 90, effort: 5 }).toFile(`public/media/hero-cut-${w}.webp`);
}
// Debug: the cut-out on paper colour, to inspect edges.
await sharp({ create: { width: meta.width, height: meta.height, channels: 3, background: '#f7f4ee' } })
  .composite([{ input: trimmed.data }]).png().toBuffer()
  .then((b) => sharp(b).resize(900).jpeg().toFile(process.argv[3] ?? 'cutout-preview.jpg'));
console.log('ok');
