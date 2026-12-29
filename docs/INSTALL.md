# Installing on a WordPress host

Needs WordPress 6.7 or later and PHP 8.1 or later. Tested on WordPress 7.2 with PHP 8.3.

## Install

1. Get the two zip files. Run `npm run build` and take them from `dist/packages/`, or download them from the preview: their names are listed in [build.json](https://eugene8aver.github.io/suscipio-website/build.json).
2. In WordPress, go to **Appearance → Themes → Add New Theme → Upload Theme**. Upload `suscipio-theme-….zip` and activate it.
3. Go to **Plugins → Add New Plugin → Upload Plugin**. Upload `suscipio-site-plugin-….zip` and activate it.
4. Go to **Settings → Permalinks**, choose **Post name**, and save.
5. Go to **Tools → Suscipio Setup** and choose **Add starter content**. This adds the homepage, the privacy policy draft, the images, the logo and the menu.

6. Optional: host the films yourself. Until you do, they play from the preview's address on GitHub. Create the folder `wp-content/themes/suscipio/assets/film/media/` on the server and copy the four files from `media/` into it. The theme then uses those copies. If the films cannot be reached, still pictures are shown instead. Updating the theme removes that folder, so copy the files again after an update.

The setup button only adds what is missing. It never overwrites a page that already exists, so it is safe on a site with content. It does set the site title, tagline, icon and homepage.

## Edit

- **Page text, photos and links:** Pages → Home or Privacy Policy.
- **Menu:** Appearance → Editor → Navigation.
- **Header and footer layout:** Appearance → Editor → Patterns → Template Parts.
- **Colours, type and spacing:** Appearance → Editor → Styles.
- **Search description of a page:** the page's Excerpt.
- **Service panels and drawings:** Pages → Home. Keep each block's Advanced → Additional CSS class, because the design depends on it.
- **Services in the form:** `services()` in `plugin/suscipio-site/includes/form.php`.

## Turn on real form submissions

The form starts in demonstration mode. It checks what people enter, then discards it.

1. Make sure the host can send email. Many hosts need an SMTP service for reliable delivery. The domain should have SPF, DKIM and DMARC records for whichever service sends the mail.
2. Go to **Settings → Consultation Form**.
3. Choose **Live**, enter the address that should receive requests, and save. The form stays in demonstration mode if the address is not valid.
4. Send a test request from the homepage, check that it arrives, and check that Reply goes to the visitor's address.

In live mode:

- each request is one plain-text email to that address, and the website keeps no copy;
- a visitor can send five requests in 15 minutes. The count uses a salted hash of their IP address that expires after 15 minutes. Behind a proxy or CDN, set up the host to pass the real visitor address, or all visitors will share one limit;
- if WordPress cannot hand over the email, the visitor is told the request was not sent;
- a successful confirmation means WordPress handed the email over. Only the inbox can confirm that it arrived.

If the host caches whole pages, exclude the homepage or keep the cache under 12 hours. The form's security token expires after 12 to 24 hours.

## Let search engines in

The preview is hidden from search engines. On the real site, clear **Settings → Reading → Discourage search engines from indexing this site** when everything on the [launch checklist](LAUNCH-CHECKLIST.md) is done. WordPress then serves its sitemap at `/wp-sitemap.xml`.

## Remove

Deactivate and delete the plugin and theme. Pages and images stay in WordPress. The plugin's only settings are the `suscipio_form` and `suscipio_social_image` options.
