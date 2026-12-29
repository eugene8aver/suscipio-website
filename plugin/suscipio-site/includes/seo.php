<?php
/**
 * Search and sharing metadata built from content editors already manage.
 *
 * Description: the page excerpt. Title, canonical link, sitemap and robots rules
 * come from WordPress, so Settings → Reading controls indexing.
 *
 * @package SuscipioSite
 */

namespace Suscipio\Site\Seo;

defined( 'ABSPATH' ) || exit;

add_action( 'init', static fn() => add_post_type_support( 'page', 'excerpt' ) );
add_action( 'wp_head', __NAMESPACE__ . '\\meta', 5 );
add_filter( 'document_title_separator', static fn() => '|' );
add_filter( 'wp_sitemaps_add_provider', static fn( $provider, $name ) => 'users' === $name ? false : $provider, 10, 2 );

/**
 * Print description, Open Graph and structured data.
 */
function meta(): void {
	if ( ! is_singular() ) {
		return;
	}
	$post        = get_queried_object();
	$description = has_excerpt( $post ) ? wp_strip_all_tags( get_the_excerpt( $post ), true ) : '';
	$name        = get_bloginfo( 'name', 'display' );
	$image_id    = (int) get_option( 'suscipio_social_image' );
	$image       = $image_id ? wp_get_attachment_image_src( $image_id, 'full' ) : false;
	$tags        = array(
		'og:type'        => 'website',
		'og:site_name'   => $name,
		'og:title'       => html_entity_decode( wp_get_document_title(), ENT_QUOTES, 'UTF-8' ),
		'og:description' => $description,
		'og:url'         => get_permalink( $post ),
		'og:locale'      => get_locale(),
	);
	if ( $image ) {
		$tags['og:image']        = $image[0];
		$tags['og:image:width']  = (string) $image[1];
		$tags['og:image:height'] = (string) $image[2];
		$tags['og:image:alt']    = (string) get_post_meta( $image_id, '_wp_attachment_image_alt', true );
	}
	if ( $description ) {
		printf( '<meta name="description" content="%s">' . "\n", esc_attr( $description ) );
	}
	foreach ( array_filter( $tags ) as $property => $content ) {
		printf( '<meta property="%s" content="%s">' . "\n", esc_attr( $property ), esc_attr( $content ) );
	}
	echo '<meta name="twitter:card" content="' . ( $image ? 'summary_large_image' : 'summary' ) . '">' . "\n";

	if ( is_front_page() ) {
		wp_print_inline_script_tag( (string) wp_json_encode( structured_data( $name, $description ), JSON_UNESCAPED_SLASHES | JSON_HEX_TAG ), array( 'type' => 'application/ld+json' ) );
	}
}

/**
 * Organization data limited to facts on the page: no address, phone or reviews.
 *
 * @param string $name        Site name.
 * @param string $description Page description.
 */
function structured_data( string $name, string $description ): array {
	$home = home_url( '/' );
	$logo = wp_get_attachment_image_url( (int) get_theme_mod( 'custom_logo' ), 'full' );
	return array(
		'@context' => 'https://schema.org',
		'@graph'   => array(
			array_filter(
				array(
					'@type'       => 'Organization',
					'@id'         => $home . '#organization',
					'name'        => $name,
					'url'         => $home,
					'logo'        => $logo ?: null,
					'description' => $description,
					'makesOffer'  => array_map(
						static fn( string $service ): array => array( '@type' => 'Offer', 'itemOffered' => array( '@type' => 'Service', 'name' => $service ) ),
						array_values( array_slice( \Suscipio\Site\Form\services(), 0, 4 ) )
					),
				)
			),
			array( '@type' => 'WebSite', '@id' => $home . '#website', 'name' => $name, 'url' => $home, 'publisher' => array( '@id' => $home . '#organization' ) ),
		),
	);
}
