<?php
/**
 * Title: Footer
 * Slug: suscipio/footer
 * Description: Logo, statement and navigation, with copyright and the privacy link below.
 * Inserter: false
 */
?>
<!-- wp:group {"className":"site-footer__inner","layout":{"type":"default"}} -->
<div class="wp-block-group site-footer__inner"><!-- wp:site-logo {"width":180,"className":"site-footer__logo"} /-->

<!-- wp:paragraph {"className":"site-footer__area"} -->
<p class="site-footer__area">Proudly serving local businesses.</p>
<!-- /wp:paragraph -->

<!-- wp:list {"className":"site-footer__links"} -->
<ul class="wp-block-list site-footer__links"><!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/#services' ) ); ?>">Services</a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/#why-us' ) ); ?>">Why Us</a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/#consultation' ) ); ?>">Contact</a></li>
<!-- /wp:list-item --></ul>
<!-- /wp:list --></div>
<!-- /wp:group -->

<!-- wp:group {"className":"site-footer__base","layout":{"type":"default"}} -->
<div class="wp-block-group site-footer__base"><!-- wp:paragraph {"className":"site-footer__legal","fontSize":"small"} -->
<p class="site-footer__legal has-small-font-size">© <?php echo esc_html( wp_date( 'Y' ) ); ?> Suscipio Consulting Inc. All rights reserved.</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"site-footer__privacy","fontSize":"small"} -->
<p class="site-footer__privacy has-small-font-size"><a href="<?php echo esc_url( home_url( '/privacy-policy/' ) ); ?>">Privacy Policy</a></p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->
