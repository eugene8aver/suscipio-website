// Renders the 1200x630 sharing image from the approved logo, fonts and lead photograph.
// Usage: node scripts/build-social.mjs   (run after build-images.mjs)
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const assets = path.resolve(import.meta.dirname, '../theme/suscipio/assets');
const data = async (file, type) => `data:${type};base64,${(await fs.readFile(path.join(assets, file))).toString('base64')}`;
const [logo, photo, serif] = await Promise.all([
  data('images/suscipio-logo-1308.webp', 'image/webp'),
  data('images/advisor-client-meeting-1600.webp', 'image/webp'),
  data('fonts/frank-ruhl-libre-latin-wght-normal.woff2', 'font/woff2'),
]);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
@font-face{font-family:F;src:url(${serif});font-weight:300 900}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;display:grid;grid-template-columns:640px 560px;background:#fff}
.t{padding:64px 48px 0 64px}.t img{width:300px;display:block}h1{margin-top:84px;font:500 58px/1.08 F;letter-spacing:-.016em;color:#0b1f3a}
.p{background:url(${photo}) 44% 30%/cover}.l{position:absolute;left:0;bottom:0;width:1200px;height:14px;background:#0b7a55}
</style><div class=t><img src="${logo}"><h1>Financial leadership for local business owners</h1></div><div class=p></div><div class=l></div>`);
await page.evaluate(() => document.fonts.ready);
const file = 'suscipio-social-1200.jpg';
const out = await sharp(await page.screenshot()).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(assets, 'images', file));
await browser.close();
const manifestPath = path.join(assets, 'images/manifest.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
manifest['suscipio-social'] = [{ file, width: 1200, height: 630, filesize: out.size }];
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(file, `${(out.size / 1024).toFixed(0)}K`);
