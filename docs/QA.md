# QA report

Version 2.0.0, 29 December 2026. Preview: https://eugene8aver.github.io/suscipio-website/

Every result below comes from a check that was run. Each push repeats them, and the [Actions page](https://github.com/eugene8aver/suscipio-website/actions) keeps the logs, results and screenshots.

## Public preview

Opened in clean browsers on a GitHub server, with no login and no earlier visit.

| Browser | Homepage visible, first visit | Reload | Service link, form, pictures | Opening film | Conversation film |
|---|---|---|---|---|---|
| Chromium 161 | 5.4 s | 3.4 s | Passed | Follows scrolling both ways | Plays |
| Firefox 162 | 4.9 s | 5.3 s | Passed | Follows scrolling both ways | Plays |
| WebKit 27.2 on Linux | 5.5 s | 4.4 s | Passed | Still pictures shown instead | Plays |

The Linux build of WebKit did not start the opening film. The same engine on macOS, which is what Safari uses, was tested separately on the public address at desktop and phone size. There, the opening film followed scrolling both ways and the conversation film played.

The preview was also opened from the development Mac in Chromium at 1440 × 900 and 390 × 844. The homepage appeared after about 12 seconds, both films worked, and there were no errors. It contacted no address other than `eugene8aver.github.io`. These times are mostly Playground's start-up, which ordinary hosting does not have.

## Checks

| Check | Where | Result |
|---|---|---|
| Films, panels, form, pages and menus | WordPress on a GitHub server | 57 passed, 3 skipped |
| The same suite and the launch page | Public preview | 59 passed, 1 skipped |
| Form delivery rules in live mode, with email captured in memory | WordPress on a GitHub server | 17 of 17 passed |
| Block editor: every block valid, edits save, settings and setup pages work | WordPress on a GitHub server | 9 of 9 passed |
| Blueprint, checksums, film files and zip contents | GitHub server | 11 of 11 passed |
| Backup preview on WordPress.org | GitHub server | Opened in Chromium and Firefox, as a visitor |

The suite covers:

- **Films:** full-screen coverage, forward and backward scrolling within about one screen, silent playback, pausing off screen, the pause button, and still pictures with reduced motion or a failed download.
- **Content and links:** every section, menu link and button, service panels by mouse and keyboard, service preselection, the privacy page and the 404 page.
- **Form:** validation, submission, errors and use without JavaScript.
- **Layout:** 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels.
- **Health:** pictures, console errors, failed requests, metadata, and no requests to other companies.

Skipped tests ran in the other place: the three launch page tests need the public preview, and the no-JavaScript test needs WordPress without Playground's launch page.

Every section was also reviewed by eye from screenshots at desktop, laptop, tablet and phone sizes, including the menu, form errors, confirmation, hover states and all four open service panels.

## Accessibility

Target: WCAG 2.2 AA.

- axe found no violations on the homepage, form errors, confirmation, privacy page, 404 page, mobile menu and launch page.
- **Text over the film** was measured against the real picture behind it, at the start, middle and end of the scroll and at three screen sizes. The lowest contrast was 5.79:1 (4.5:1 needed).
- The other colour pairs were calculated. The lowest for text is 4.88:1 (4.5:1 needed) and for lines and symbols 4.64:1 (3:1 needed).
- The form can be completed with a keyboard alone. Touch targets are at least 44 pixels tall.
- Nobody has tested the site with a screen reader yet. Automated checks cannot replace that.

## Speed

Measured on the website itself, without Playground's start-up. Middle value of three runs with an empty cache.

| | Target | Phone | Desktop |
|---|---|---|---|
| Largest Contentful Paint | 2.5 s or less | 2.31 s | 0.74 s |
| Interaction to Next Paint | 200 ms or less | 32 ms | 32 ms |
| Cumulative Layout Shift | 0.1 or less | 0 | 0 |
| Downloaded 1.2 seconds after loading, films included | | 557 KB | 5,060 KB |

The films start downloading after the page has loaded, so they do not delay it. The opening film is 4.6 MB on large screens and 3.2 MB on phones. The conversation film is 2.5 MB or 1.1 MB, and loads only as the visitor approaches it.

During a steady two-second scroll the opening film showed about 34 new pictures a second and the page stayed at 60 frames a second, on desktop and with a processor slowed four times.

The phone profile uses a processor slowed four times, a 1.6 Mbit/s connection and 150 ms latency. These are laboratory figures from a GitHub server. WordPress ran inside Playground, which took about 0.7 seconds to answer, so real hosting will give different numbers. A run on the development Mac put the phone's Largest Contentful Paint at 2.46 seconds, which is close to the target. Interaction to Next Paint comes from scripted clicks and typing. Lighthouse was not run, so there is no Lighthouse score.

## Copy

The website's text was compared with the client's document. All of it is present, with these deliberate differences:

- "Proudly serving local businesses in [Your City / Region]" ends at "businesses", because no location was supplied.
- Labels set in capitals in the document use sentence case.
- The demonstration notices and the privacy policy draft were written for this website.

## Known limits

- Both supplied films are 854 × 480 pixels. They were enlarged and sharpened, but they look softer than a 1920 × 1080 original would on a large screen.
- Real phones were not used. Phone results come from emulated screens and touch.
- Playground writes one service worker message to Firefox's console each time the preview opens. The official WordPress.org copy does the same. No request or picture fails, and ordinary WordPress hosting does not use this service worker.
- Email delivery cannot be tested until there is a host and a recipient. See [INSTALL.md](INSTALL.md).
