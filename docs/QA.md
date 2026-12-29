# QA report

29 December 2026. Preview: https://eugene8aver.github.io/suscipio-website/

Every result below comes from a check that was run. Each push repeats them, and the [Actions page](https://github.com/eugene8aver/suscipio-website/actions) keeps the logs, results and screenshots.

## Public preview

Opened in clean browsers on a GitHub server, with no login and no earlier visit.

@@PUBLIC@@

It was also opened from a Mac on a home connection with every local server stopped: the homepage appeared after 11 seconds and 14.3 MB of downloads. The form was submitted there at phone size.

## Checks

| Check | Where | Result |
|---|---|---|
| Website suite | WordPress on a GitHub server | 47 of 47 passed |
| Website suite and launch page | Public preview | @@SUITE@@ |
| Form delivery rules in live mode, with email captured in memory | WordPress on a GitHub server | 16 of 16 passed |
| Block editor: every block valid, edits save, settings and setup pages work | WordPress on a GitHub server | 9 of 9 passed |
| Blueprint, checksums and zip contents | GitHub server | 9 of 9 passed |
| Backup preview on WordPress.org | GitHub server | @@BACKUP@@ |

The suite covers the homepage, every menu link and button, service preselection, the mobile menu, form validation and submission, the privacy page, logo links, keyboard use, images, console errors, failed requests, metadata, and layouts at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels. The no-JavaScript test is skipped on the public preview because Playground itself needs JavaScript. It passes on ordinary WordPress.

## Accessibility

Target: WCAG 2.2 AA.

- axe found no violations on the homepage, form errors, confirmation, privacy page, 404 page, mobile menu and launch page.
- axe could not judge some text contrast by itself. All 15 colour pairs were calculated by hand. The lowest for text is 4.60:1 (4.5:1 needed) and for form borders 3.65:1 (3:1 needed).
- The form can be completed with a keyboard alone. Touch targets are at least 44 pixels tall.
- Nobody has tested the site with a screen reader yet. Automated checks cannot replace that.

## Speed

Measured on the website itself, without Playground's start-up. Middle value of three runs with an empty cache.

| | Target | Phone | Desktop |
|---|---|---|---|
| Largest Contentful Paint | 2.5 s or less | 2.29 s | 0.89 s |
| Interaction to Next Paint | 200 ms or less | 24 ms | 32 ms |
| Cumulative Layout Shift | 0.1 or less | 0 | 0 |
| Downloaded before scrolling | | 470 KB | 450 KB |

The phone profile uses a processor slowed four times, a 1.6 Mbit/s connection and 150 ms latency. These are laboratory figures from a GitHub server. WordPress ran inside Playground, which took about 0.8 seconds to answer, so real hosting will give different numbers. Interaction to Next Paint comes from scripted clicks and typing. Lighthouse was not run, so there is no Lighthouse score.

## Copy

The website's text was compared with the client's document. All of it is present, with these deliberate differences:

- "Proudly serving local businesses in [Your City / Region]" ends at "businesses", because no location was supplied.
- Labels set in capitals in the document use sentence case.
- The demonstration notices and the privacy policy draft were written for this website.

## Known limits

- Playground on Firefox writes messages from its service worker to the console when the page is reloaded. The page still opens correctly.
- Real phones were not used. Phone results come from emulated screens and touch.
- Email delivery cannot be tested until there is a host and a recipient. See [INSTALL.md](INSTALL.md).
