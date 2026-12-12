// Builds the site's images into public/media: crops, a light warm grade so stock and Instagram frames
// sit in one palette, and WebP at a few widths. Run: node scripts/media.mjs <stock dir> <reels dir>
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [stockDir, reelsDir] = process.argv.slice(2);
const out = path.resolve('public/media');
fs.mkdirSync(out, { recursive: true });

// A soft, warm wash (beige, low strength) to pull every photo toward the paper and skin tones.
async function grade(img, w, h) {
  const wash = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 214, g: 186, b: 152, alpha: 0.16 } } })
    .png()
    .toBuffer();
  return img.modulate({ saturation: 0.84, brightness: 1.02 }).composite([{ input: wash, blend: 'soft-light' }]);
}

async function make(name, src, { crop, ratio, widths, attention = false }) {
  let base = sharp(src).rotate();
  if (crop) base = base.extract(crop);
  const meta = await base.clone().toBuffer({ resolveWithObject: true });
  let { width, height } = meta.info;
  let buf = meta.data;
  if (ratio) {
    const targetH = Math.round(width / ratio);
    const [w, h] = targetH <= height ? [width, targetH] : [Math.round(height * ratio), height];
    buf = await sharp(buf).resize(w, h, { fit: 'cover', position: attention ? sharp.strategy.attention : 'centre' }).toBuffer();
    width = w; height = h;
  }
  const graded = await (await grade(sharp(buf), width, height)).toBuffer();
  for (const w of widths) {
    if (w > width) continue;
    await sharp(graded).resize(w).webp({ quality: 74, effort: 5 }).toFile(path.join(out, `${name}-${w}.webp`));
  }
  console.log(name, `${width}x${height}`, widths.filter((w) => w <= width).join(','));
}

const S = (f) => path.join(stockDir, f);
const R = (f) => path.join(reelsDir, f);

await make('hero', S('hero.jpg'), { crop: { left: 540, top: 0, width: 1260, height: 1575 }, widths: [640, 960, 1260] });
await make('neck', S('neck.jpg'), { ratio: 4 / 5, widths: [600, 900, 1200], attention: true });
await make('shoulder', S('shoulder.jpg'), { ratio: 4 / 5, widths: [600, 900, 1200], attention: true });
await make('posture', S('posture.jpg'), { ratio: 4 / 5, widths: [600, 900, 1200], attention: true });
await make('lowerback', S('lowerback.jpg'), { ratio: 4 / 5, widths: [600, 900, 1200], attention: true });
await make('sciatica', S('sciatica.jpg'), { ratio: 4 / 5, widths: [600, 900, 1200], attention: true });
await make('joint', S('joint.jpg'), { ratio: 4 / 5, widths: [600, 900, 1200], attention: true });
await make('hands', S('hands.jpg'), { ratio: 3 / 2, widths: [800, 1200, 1600] });

for (const f of fs.readdirSync(reelsDir).filter((f) => f.endsWith('.jpg'))) {
  const id = f.replace('.jpg', '');
  await make(`reel-${id}`, R(f), { ratio: 9 / 16, widths: [360, 540] });
}
// Portrait of him, cropped from a clinic reel until the portrait shoot.
await make('portrait', R('DegVqRPvWBD.jpg'), { crop: { left: 380, top: 360, width: 336, height: 420 }, widths: [336] });
