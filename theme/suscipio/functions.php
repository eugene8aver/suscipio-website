<?php
/**
 * Suscipio theme setup.
 *
 * Presentation only. Form handling, metadata and starter content live in the
 * Suscipio Site plugin.
 *
 * @package Suscipio
 */

defined( 'ABSPATH' ) || exit;

const SUSCIPIO_THEME_VERSION = '1.0.0';

add_action( 'after_setup_theme', 'suscipio_theme_setup' );
/**
 * Register theme features and the editor stylesheet.
 */
function suscipio_theme_setup(): void {
	add_theme_support( 'custom-logo', array( 'flex-width' => true, 'flex-height' => true ) );
	add_theme_support( 'responsive-embeds' );
	add_theme_support( 'html5', array( 'style', 'script' ) );
	add_editor_style( array( 'assets/css/site.css', 'assets/css/editor.css' ) );
	remove_theme_support( 'core-block-patterns' );
}

add_action( 'init', 'suscipio_register_block_assets' );
/**
 * Register the pattern category and the text-link button style.
 */
function suscipio_register_block_assets(): void {
	register_block_pattern_category( 'suscipio', array( 'label' => __( 'Suscipio', 'suscipio' ) ) );
	register_block_style( 'core/button', array( 'name' => 'text', 'label' => __( 'Text link', 'suscipio' ) ) );
}

add_action( 'wp_enqueue_scripts', 'suscipio_enqueue_assets' );
/**
 * Enqueue the stylesheet and the small behaviour script.
 */
function suscipio_enqueue_assets(): void {
	wp_enqueue_style( 'suscipio', get_theme_file_uri( 'assets/css/site.css' ), array(), SUSCIPIO_THEME_VERSION );
	wp_enqueue_script(
		'suscipio',
		get_theme_file_uri( 'assets/js/site.js' ),
		array(),
		SUSCIPIO_THEME_VERSION,
		array( 'strategy' => 'defer', 'in_footer' => true )
	);
}

// The design uses no emoji, so skip the script WordPress adds to draw them on old browsers.
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );
remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );

add_action( 'wp_head', 'suscipio_preload_fonts', 2 );
/**
 * Preload the two self-hosted font files so headings do not reflow.
 */
function suscipio_preload_fonts(): void {
	foreach ( array( 'frank-ruhl-libre-latin-wght-normal', 'schibsted-grotesk-latin-wght-normal' ) as $font ) {
		printf(
			'<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>' . "\n",
			esc_url( get_theme_file_uri( "assets/fonts/{$font}.woff2" ) )
		);
	}
}

add_filter( 'render_block_core/image', 'suscipio_image_sizes', 20, 2 );
/**
 * Tell the browser how wide each art-directed photograph really is.
 *
 * WordPress assumes images span the viewport, which would download files far
 * larger than these layouts need.
 *
 * @param string $html  Rendered block.
 * @param array  $block Parsed block.
 */
function suscipio_image_sizes( string $html, array $block ): string {
	// Photographs are cropped by height, so each needs more width than its frame.
	$sizes = array(
		'hero__media'   => '(min-width: 1000px) 62vw, 100vw',
		'why__media'    => '(min-width: 1000px) 76vw, 104vw',
		'local__lead'   => '(min-width: 1000px) 38rem, 100vw',
		'local__second' => '(min-width: 1000px) 29rem, 72vw',
		'local__third'  => '(min-width: 1000px) 21rem, 52vw',
	);
	$class = $block['attrs']['className'] ?? '';
	foreach ( $sizes as $name => $value ) {
		if ( ! str_contains( $class, $name ) ) {
			continue;
		}
		$tags = new WP_HTML_Tag_Processor( $html );
		if ( $tags->next_tag( 'img' ) ) {
			$tags->set_attribute( 'sizes', $value );
			$html = $tags->get_updated_html();
		}
	}
	return $html;
}

add_filter( 'render_block', 'suscipio_keep_compounds', 10, 2 );
/**
 * Keep short hyphenated words such as "no-pressure" on one line.
 *
 * Only visible text is touched; tags and attributes are left alone.
 *
 * @param string $html  Rendered block.
 * @param array  $block Parsed block.
 */
function suscipio_keep_compounds( string $html, array $block ): string {
	if ( ! in_array( $block['blockName'], array( 'core/paragraph', 'core/heading' ), true ) || ! str_contains( $html, '-' ) ) {
		return $html;
	}
	$parts = preg_split( '/(<[^>]*>)/', $html, -1, PREG_SPLIT_DELIM_CAPTURE );
	foreach ( $parts as $i => $part ) {
		if ( 0 === $i % 2 ) {
			$parts[ $i ] = preg_replace( '/(?<![\w-])[A-Za-z]{2,4}(?:-[A-Za-z]+)+(?![\w-])/', '<span class="nowrap">$0</span>', $part );
		}
	}
	return implode( '', $parts );
}
