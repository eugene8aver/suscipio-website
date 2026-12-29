// Crops, grades and resizes the licensed originals into the theme's image set.
// Usage: node scripts/build-images.mjs <originals-dir> [logo-file]
// Without a logo file, the logo and icon already in the theme are left as they are.
// Originals are not committed: docs/ASSETS.md lists every source.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const [originals, logo] = process.argv.slice(2);
const out = path.resolve(import.meta.dirname, '../theme/suscipio/assets/images');
const widths = [480, 768, 1080, 1600];

// Crop boxes are fractions of the original: x, y, width, height.
const photos = {
  'cheesemakers-copper-vat': { file: 'vat2.jpg', crop: [0, 0.08, 0.56, 0.92], saturation: 0.62, brightness: 0.98, tint: [0.95, 0.99, 1.05] },
  'potter-at-wheel': { file: 'potter.jpg', crop: [0.02, 0, 0.76, 1], saturation: 0.95, brightness: 1.04, tint: [1.03, 1, 0.965] },
  'studio-owner-on-phone': { file: 'studio.jpg', crop: [0.36, 0.08, 0.5, 0.92], saturation: 0.82, brightness: 0.98, tint: [1.02, 1, 0.97] },
};

const before = JSON.parse(await fs.readFile(path.join(out, 'manifest.json'), 'utf8'));
const manifest = Object.fromEntries(Object.entries(before).filter(([name]) => name.startsWith('suscipio-')));
await Promise.all(Object.entries(photos).map(async ([name, p]) => {
  const src = path.join(originals, p.file);
  const { width, height } = await sharp(src).metadata();
  const [x, y, w, h] = p.crop;
  let base = sharp(src).extract({
    left: Math.round(x * width), top: Math.round(y * height),
    width: Math.floor(w * width), height: Math.floor(h * height),
  }).modulate({ saturation: p.saturation, brightness: p.brightness });
  if (p.tint) base = base.linear(p.tint, [0, 0, 0]);
  const { data, info } = await base.png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
  manifest[name] = [];
  for (const target of widths) {
    const tw = Math.min(target, info.width);
    if (manifest[name].some((s) => s.width === tw)) continue;
    const file = `${name}-${tw}.webp`;
    const r = await sharp(data).resize(tw).webp({ quality: 78, effort: 6, smartSubsample: true }).toFile(path.join(out, file));
    manifest[name].push({ file, width: r.width, height: r.height, filesize: r.size });
  }
}));

if (logo) {
  // Logo: only the empty transparent margin is removed. Lossless at every size.
  const mark = await sharp(logo).trim({ threshold: 8 }).png().toBuffer();
  manifest['suscipio-logo'] = [];
  for (const w of [480, 1308]) {
    const file = `suscipio-logo-${w}.webp`;
    const r = await sharp(mark).resize(w).webp({ lossless: true, effort: 6 }).toFile(path.join(out, file));
    manifest['suscipio-logo'].push({ file, width: r.width, height: r.height, filesize: r.size });
  }

  // Site icon: the symbol cropped from the same file, unchanged.
  const symbol = await sharp(logo).extract({ left: 331, top: 177, width: 319, height: 318 }).png().toBuffer();
  manifest['suscipio-icon'] = [];
  for (const w of [32, 180, 192, 270, 512]) {
    const file = `suscipio-icon-${w}.png`;
    const r = await sharp(symbol).resize(w, w, { fit: 'fill' }).png({ compressionLevel: 9, effort: 10, palette: true, quality: 100 }).toFile(path.join(out, file));
    manifest['suscipio-icon'].push({ file, width: w, height: w, filesize: r.size });
  }
}

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await fs.writeFile(path.join(out, 'manifest.json'), JSON.stringify(sorted, null, 2) + '\n');
for (const [k, v] of Object.entries(sorted)) console.log(k, v.map((s) => `${s.width}x${s.height} ${(s.filesize / 1024).toFixed(0)}K`).join(' | '));
