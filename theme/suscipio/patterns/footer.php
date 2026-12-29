<?php
/**
 * Title: Footer
 * Slug: suscipio/footer
 * Description: Logo, navigation, copyright and privacy link.
 * Inserter: false
 */
?>
<!-- wp:group {"className":"container site-footer__inner","layout":{"type":"default"}} -->
<div class="wp-block-group container site-footer__inner"><!-- wp:site-logo {"width":212,"className":"site-footer__logo"} /-->

<!-- wp:list {"className":"site-footer__links"} -->
<ul class="wp-block-list site-footer__links"><!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/#services' ) ); ?>">Services</a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/#why-us' ) ); ?>">Why Us</a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/#consultation' ) ); ?>">Contact</a></li>
<!-- /wp:list-item -->

<!-- wp:list-item -->
<li><a href="<?php echo esc_url( home_url( '/privacy-policy/' ) ); ?>">Privacy Policy</a></li>
<!-- /wp:list-item --></ul>
<!-- /wp:list -->

<!-- wp:paragraph {"className":"site-footer__legal","fontSize":"small"} -->
<p class="site-footer__legal has-small-font-size">© <?php echo esc_html( wp_date( 'Y' ) ); ?> Suscipio Consulting Inc. All rights reserved.</p>
<!-- /wp:paragraph -->

<!-- wp:paragraph {"className":"site-footer__area","fontSize":"small"} -->
<p class="site-footer__area has-small-font-size">Proudly serving local businesses.</p>
<!-- /wp:paragraph --></div>
<!-- /wp:group -->
