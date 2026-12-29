// Renders the 1200x630 sharing image from the approved logo, fonts and the finished frame of the opening film.
// Usage: node scripts/build-social.mjs   (run after build-images.mjs)
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const assets = path.resolve(import.meta.dirname, '../theme/suscipio/assets');
const data = async (file, type) => `data:${type};base64,${(await fs.readFile(path.join(assets, file))).toString('base64')}`;
const [logo, photo, serif] = await Promise.all([
  data('images/suscipio-logo-1308.webp', 'image/webp'),
  data('film/growth-complete.webp', 'image/webp'),
  data('fonts/noto-serif-display-latin.woff2', 'font/woff2'),
]);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
@font-face{font-family:F;src:url(${serif});font-weight:400 600}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;position:relative;background:linear-gradient(80deg,rgba(0,18,40,.86) 18%,rgba(0,18,40,.5) 55%,rgba(0,18,40,.1)),url(${photo}) 50% 0/cover}
.p{position:absolute;left:0;top:0;padding:30px 34px 28px 64px;background:#fff;border-radius:0 0 4px 0}.p img{width:290px;display:block}h1{position:absolute;left:64px;bottom:60px;width:900px;font:400 88px/1 F;letter-spacing:-.022em;color:#fff}
</style><div class=p><img src="${logo}"></div><h1>Financial leadership for local business owners</h1>`);
await page.evaluate(() => document.fonts.ready);
const file = 'suscipio-social-1200.jpg';
const out = await sharp(await page.screenshot()).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(assets, 'images', file));
await browser.close();
const manifestPath = path.join(assets, 'images/manifest.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
manifest['suscipio-social'] = [{ file, width: 1200, height: 630, filesize: out.size }];
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(file, `${(out.size / 1024).toFixed(0)}K`);
