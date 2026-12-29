# Suscipio Consulting Inc. website

A custom WordPress block theme and a small companion plugin, with a public preview that runs real WordPress in the visitor's browser.

**Preview:** https://eugene8aver.github.io/suscipio-website/

The first visit downloads WordPress and takes a little while. Every visitor gets a private temporary copy, and nothing typed into the form leaves their browser.

## What is here

| Folder | Contents |
|---|---|
| `theme/suscipio` | Design only: `theme.json`, templates, patterns, styles, fonts, images and drawings |
| `media` | The two films, prepared for the web and published next to the preview |
| `plugin/suscipio-site` | Consultation form, search metadata and the starter content installer |
| `playground` | Blueprint and setup script for the preview |
| `launcher` | The page that opens the preview |
| `scripts` | Local server, packaging, and preparation of films, photographs, drawings and the sharing image |
| `tests` | Browser, editor, form delivery and performance checks |
| `docs` | Installation, launch checklist, asset licences and QA report |

## Documents

- [Installing on a WordPress host and turning on the form](docs/INSTALL.md)
- [What is needed before launch](docs/LAUNCH-CHECKLIST.md)
- [Film, photo, drawing, font and logo sources](docs/ASSETS.md)
- [QA report](docs/QA.md)

## Working on it

Needs Node.js 24.18 or later.

```bash
npm ci
npx playwright install chromium
npm start               # WordPress at http://127.0.0.1:9400
npm test                # Browser checks against that server
npm run test:live-mode  # Email delivery rules, with email captured in memory
npm run test:editor     # Every block opens in the editor without repair prompts
npm run build           # Theme zip, plugin zip and preview in dist/
```

Page content is created from the theme's patterns when WordPress starts, so restart `npm start` after editing a file in `theme/suscipio/patterns`.

## How the design moves

- **Opening film.** Scrolling moves it forward and back. The page fetches the whole file first, then steps through it from memory, which keeps it smooth and works in Safari. Every fourth frame is a key frame for the same reason.
- **Conversation film.** It loads as the visitor approaches, plays silently while on screen, and has a pause button.
- **Fallbacks.** With reduced motion, a slow or data-saving connection, a failed download or no JavaScript, visitors see still pictures and complete drawings instead. All text, links and the form work the same.
- **In the editor,** films and drawings are ordinary image blocks. The theme adds the movement on the website only.

To replace a film, put the new file in `media-originals/` as `growth.mp4` or `consultation.mp4` and run `node scripts/build-video.mjs` (needs ffmpeg). The supplied films are 854 × 480 pixels. Files at 1920 × 1080 would look noticeably sharper on large screens.

Each push to `main` runs the checks, publishes the preview to GitHub Pages, and then tests the public address in Chromium, Firefox and WebKit.

## How the preview works

`launcher/` starts [WordPress Playground](https://developer.wordpress.org/playground/), applies `playground/blueprint.json`, and shows the homepage. WordPress 7.2 and PHP 8.3 are pinned. The Playground files are served from [`eugene8aver.github.io`](https://github.com/eugene8aver/eugene8aver.github.io) instead of playground.wordpress.net, as the Playground documentation [recommends](https://developer.wordpress.org/playground/developers/architecture/host-your-own-playground/) for anything people rely on. If that copy cannot start, the launcher offers the same Blueprint on WordPress.org.
