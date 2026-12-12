// Social share image (1200x630): paper panel with the badge and name, hero photo on the right.
// Run after scripts/media.mjs and scripts/badge.mjs: node scripts/og.mjs
import sharp from 'sharp';

const W = 1200, H = 630;
// The hero cut-out, flattened onto the paper colour.
const photo = await sharp('public/media/hero-cut-1100.webp').resize(560, H, { fit: 'cover', position: 'top' }).flatten({ background: '#f7f4ee' }).toBuffer();
const badge = await sharp('public/brand/3shul-badge.svg').resize(132, 132).png().toBuffer();
const text = Buffer.from(`<svg width="${W - 560}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .n { font-family: Georgia, 'Times New Roman', serif; font-size: 76px; fill: #1f1b16; }
    .s { font-family: 'Segoe UI', Arial, sans-serif; font-size: 26px; fill: #5e554a; }
    .l { font-family: Georgia, serif; font-size: 36px; fill: #23423b; }
  </style>
  <text x="72" y="330" class="n">Gowri Shankar</text>
  <text x="74" y="378" class="s">3shul Chiropractor, Hyderabad</text>
  <text x="72" y="486" class="l">Neck, back and joint pain,</text>
  <text x="72" y="532" class="l">treated by hand.</text>
</svg>`);

await sharp({ create: { width: W, height: H, channels: 3, background: '#f7f4ee' } })
  .composite([
    { input: photo, left: W - 560, top: 0 },
    { input: text, left: 0, top: 0 },
    { input: badge, left: 72, top: 96 },
  ])
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile('public/og.jpg');
console.log('wrote public/og.jpg');
