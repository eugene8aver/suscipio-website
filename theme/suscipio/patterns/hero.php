<?php
/**
 * Title: Hero film with core advantages
 * Slug: suscipio/hero
 * Description: Full-screen film that plays as the visitor scrolls, with the headline, calls to action and the three core advantages.
 * Categories: suscipio
 * Viewport Width: 1440
 */
$film       = get_theme_file_uri( 'assets/film/' );
$advantages = array(
	'Proudly Supporting Local Businesses' => 'Your neighbors, your community, your success.',
	'Custom-Tailored Strategies'          => 'No templates. Every plan is built around your business.',
	'Proactive Financial Leadership'      => 'We flag the problems before they become emergencies.',
);
?>
<!-- wp:group {"tagName":"section","metadata":{"name":"Hero"},"className":"hero","layout":{"type":"default"}} -->
<section class="wp-block-group hero"><!-- wp:group {"metadata":{"name":"Film"},"className":"hero__film","layout":{"type":"default"}} -->
<div class="wp-block-group hero__film"><!-- wp:image {"sizeSlug":"full","linkDestination":"none","className":"film film\u002d\u002dgrowth"} -->
<figure class="wp-block-image size-full film film--growth"><img src="<?php echo esc_url( $film . 'growth-start.webp' ); ?>" alt="Stacks of coins on a wooden table, with a city skyline at night behind them"/></figure>
<!-- /wp:image -->

<!-- wp:image {"sizeSlug":"full","linkDestination":"none","className":"film-end"} -->
<figure class="wp-block-image size-full film-end"><img src="<?php echo esc_url( $film . 'growth-complete.webp' ); ?>" alt="The same scene at sunrise, with rising charts, arrows, a team and a glowing light bulb sketched over it"/></figure>
<!-- /wp:image --></div>
<!-- /wp:group -->

<!-- wp:group {"className":"hero__copy","layout":{"type":"default"}} -->
<div class="wp-block-group hero__copy"><!-- wp:heading {"level":1} -->
<h1 class="wp-block-heading"><strong>From Stress to Strategy:</strong> Expert Financial Guidance for Your Local Business</h1>
<!-- /wp:heading -->

<!-- wp:group {"className":"hero__lower","layout":{"type":"default"}} -->
<div class="wp-block-group hero__lower"><!-- wp:paragraph {"className":"hero__label"} -->
<p class="hero__label">Financial leadership for local business owners</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"hero__intro","fontSize":"lead"} -->
<p class="hero__intro has-lead-font-size">You started your business to serve your customers, not to wrestle with spreadsheets at midnight. We take over the financial heavy lifting, so you finally know where you stand, what comes next, and can get back to running the business you built.</p>
<!-- /wp:paragraph -->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="#consultation">Schedule a Call</a></div>
<!-- /wp:button -->

<!-- wp:button {"className":"is-style-outline"} -->
<div class="wp-block-button is-style-outline"><a class="wp-block-button__link wp-element-button" href="#services">View Our Services</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->

<!-- wp:paragraph {"className":"hero__note","fontSize":"small"} -->
<p class="hero__note has-small-font-size">Free, no-pressure first conversation. Plain-English answers, no jargon.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:group --></div>
<!-- /wp:group --></section>
<!-- /wp:group -->

<!-- wp:group {"metadata":{"name":"Core advantages"},"className":"advantages","layout":{"type":"default"}} -->
<div class="wp-block-group advantages"><?php foreach ( $advantages as $title => $text ) : ?><!-- wp:group {"className":"advantage","layout":{"type":"default"}} -->
<div class="wp-block-group advantage"><!-- wp:heading -->
<h2 class="wp-block-heading"><?php echo esc_html( $title ); ?></h2>
<!-- /wp:heading -->

<!-- wp:paragraph -->
<p><?php echo esc_html( $text ); ?></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->

<?php endforeach; ?></div>
<!-- /wp:group -->
