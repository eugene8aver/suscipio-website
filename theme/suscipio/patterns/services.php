<?php
/**
 * Title: Services
 * Slug: suscipio/services
 * Description: Section introduction, the four services as panels that open for details, and the closing consultation prompt.
 * Categories: suscipio
 * Viewport Width: 1440
 */
$services = array(
	array(
		'name'    => 'Fractional CFO',
		'slug'    => 'fractional-cfo',
		'drawing' => 'forecast',
		'promise' => 'Big-picture leadership without the full-time salary',
		'body'    => 'Think of us as the CFO your business deserves, on a schedule that fits your budget. We build your growth forecast, plan your cash needs, and help you make big decisions like hiring, expanding or buying equipment with real numbers behind them.',
		'fit'     => "You're growing and wondering whether you can afford your next move.",
	),
	array(
		'name'    => 'Controllership',
		'slug'    => 'controllership',
		'drawing' => 'ledger',
		'promise' => 'Your day-to-day financial health, handled',
		'body'    => "We keep a close eye on your numbers so you don't have to. That means accurate books, clean month-end closes, tight cash flow, and everything in order for tax time and your lender. You get reports you can actually read, delivered on time.",
		'fit'     => "You're never quite sure your books are right or your cash is safe.",
	),
	array(
		'name'    => 'ERP Implementation',
		'slug'    => 'erp-implementation',
		'drawing' => 'connect',
		'promise' => 'Leave the spreadsheets behind for software that works',
		'body'    => 'Outgrowing spreadsheets or a clunky old system? We help you choose, set up and launch a modern accounting platform that fits how you work, and we train your team so the switch feels smooth instead of scary.',
		'fit'     => 'You spend hours copying numbers from one place to another.',
	),
	array(
		'name'    => 'Process Improvement',
		'slug'    => 'process-improvement',
		'drawing' => 'untangle',
		'promise' => 'Save time and money by fixing what slows you down',
		'body'    => 'We look at how work really flows through your business, from quote to invoice to payment. Then we remove the bottlenecks, automate repetitive billing, and uncover the quiet costs that are eating into your profit.',
		'fit'     => "You're chasing payments, re-entering data, or doing tasks software could handle.",
	),
);
?>
<!-- wp:group {"tagName":"section","metadata":{"name":"Services"},"className":"services","layout":{"type":"default"}} -->
<section id="services" class="wp-block-group services"><!-- wp:group {"className":"services__intro","layout":{"type":"default"}} -->
<div class="wp-block-group services__intro"><!-- wp:paragraph {"className":"section__label"} -->
<p class="section__label">How we help</p>
<!-- /wp:paragraph -->

<!-- wp:heading -->
<h2 class="wp-block-heading">Financial Help That Fits a Local Business</h2>
<!-- /wp:heading -->

<!-- wp:paragraph {"className":"services__text","fontSize":"lead"} -->
<p class="services__text has-lead-font-size">You don't need a Big Four firm or a full-time executive. You need a trusted partner who understands your business, speaks your language, and handles the numbers so you can focus on your customers. Here is how we do that.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->

<!-- wp:group {"metadata":{"name":"Service panels"},"className":"services__panels","layout":{"type":"default"}} -->
<div class="wp-block-group services__panels"><?php foreach ( $services as $service ) : ?><!-- wp:group {"tagName":"article","metadata":{"name":"<?php echo esc_attr( $service['name'] ); ?>"},"className":"service service\u002d\u002d<?php echo esc_attr( $service['drawing'] ); ?>","layout":{"type":"default"}} -->
<article class="wp-block-group service service--<?php echo esc_attr( $service['drawing'] ); ?>"><!-- wp:heading {"level":3,"className":"service__name"} -->
<h3 class="wp-block-heading service__name"><?php echo esc_html( $service['name'] ); ?></h3>
<!-- /wp:heading -->

<!-- wp:image {"sizeSlug":"full","linkDestination":"none","className":"drawing"} -->
<figure class="wp-block-image size-full drawing"><img src="<?php echo esc_url( get_theme_file_uri( "assets/drawings/{$service['drawing']}.svg" ) ); ?>" alt=""/></figure>
<!-- /wp:image -->

<!-- wp:paragraph {"className":"service__promise"} -->
<p class="service__promise"><?php echo esc_html( $service['promise'] ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:group {"metadata":{"name":"Details"},"className":"service__more","layout":{"type":"default"}} -->
<div class="wp-block-group service__more"><!-- wp:group {"className":"service__details","layout":{"type":"default"}} -->
<div class="wp-block-group service__details"><!-- wp:paragraph {"className":"service__body"} -->
<p class="service__body"><?php echo wp_kses_post( $service['body'] ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"service__fit"} -->
<p class="service__fit"><strong>Ideal if:</strong> <?php echo wp_kses_post( $service['fit'] ); ?></p>
<!-- /wp:paragraph -->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button {"className":"is-style-text"} -->
<div class="wp-block-button is-style-text"><a class="wp-block-button__link wp-element-button" href="?service=<?php echo esc_attr( $service['slug'] ); ?>#consultation">Talk to us about this</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:group --></div>
<!-- /wp:group --></article>
<!-- /wp:group -->

<?php endforeach; ?></div>
<!-- /wp:group -->

<!-- wp:group {"metadata":{"name":"Consultation prompt"},"className":"services__prompt","layout":{"type":"default"}} -->
<div class="wp-block-group services__prompt"><!-- wp:paragraph {"className":"services__prompt-text"} -->
<p class="services__prompt-text">Not sure which service fits? Tell us what's keeping you up at night and we'll point you in the right direction.</p>
<!-- /wp:paragraph -->

<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="?service=not-sure#consultation">Talk to Us</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons --></div>
<!-- /wp:group --></section>
<!-- /wp:group -->
