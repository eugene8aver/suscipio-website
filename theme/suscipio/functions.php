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

const SUSCIPIO_THEME_VERSION = '2.0.0';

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
	wp_style_add_data( 'suscipio', 'path', get_theme_file_path( 'assets/css/site.css' ) ); // Lets WordPress print it in the page.
	wp_enqueue_script(
		'suscipio',
		get_theme_file_uri( 'assets/js/site.js' ),
		array(),
		SUSCIPIO_THEME_VERSION,
		array( 'strategy' => 'defer', 'in_footer' => true )
	);
}

// Print the stylesheet in the page: on a slow phone connection, text then appears without waiting for a second request.
add_filter( 'styles_inline_size_limit', static fn(): int => 100_000 );

// The design uses no emoji, so skip the script WordPress adds to draw them on old browsers.
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );
remove_action( 'wp_enqueue_scripts', 'wp_enqueue_emoji_styles' );

add_action( 'wp_head', 'suscipio_preload_fonts', 2 );
/**
 * Preload the two self-hosted font files so headings do not reflow.
 */
function suscipio_preload_fonts(): void {
	foreach ( array( 'noto-serif-display-latin', 'instrument-sans-latin' ) as $font ) {
		printf(
			'<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>' . "\n",
			esc_url( get_theme_file_uri( "assets/fonts/{$font}.woff2" ) )
		);
	}
}

add_action( 'wp_head', 'suscipio_early_state', 0 );
/**
 * Tell the stylesheet, before anything is drawn, whether scripts run and motion is welcome.
 *
 * Without this the page would first appear in its still form and then jump.
 */
function suscipio_early_state(): void {
	wp_print_inline_script_tag( "document.documentElement.classList.add('js',matchMedia('(prefers-reduced-motion: reduce)').matches?'still':'motion')" );
}

/**
 * Address of a film file.
 *
 * Films are kept out of the theme package so it stays small. A copy placed in
 * assets/film/media/ inside the theme is used first; otherwise the film comes
 * from the address in SUSCIPIO_FILM_BASE.
 *
 * @param string $file File name from assets/film/films.json.
 */
function suscipio_film_url( string $file ): string {
	if ( file_exists( get_theme_file_path( "assets/film/media/{$file}" ) ) ) {
		return get_theme_file_uri( "assets/film/media/{$file}" );
	}
	$base = defined( 'SUSCIPIO_FILM_BASE' ) ? SUSCIPIO_FILM_BASE : 'https://eugene8aver.github.io/suscipio-website/media/';
	return trailingslashit( $base ) . $file;
}

add_filter( 'render_block_core/image', 'suscipio_image_block', 20, 2 );
/**
 * Finish the images this design gives a special role.
 *
 * In the editor they are ordinary image blocks. On the website a "film" image
 * gains its video, a "drawing" is placed inline so it can draw itself, and
 * photographs state their real width so browsers download the right size.
 *
 * @param string $html  Rendered block.
 * @param array  $block Parsed block.
 */
function suscipio_image_block( string $html, array $block ): string {
	$classes = explode( ' ', $block['attrs']['className'] ?? '' );

	if ( in_array( 'drawing', $classes, true ) ) {
		if ( ! preg_match( '#/assets/drawings/([a-z-]+)\.svg"#', $html, $match ) ) {
			return $html;
		}
		$file = get_theme_file_path( "assets/drawings/{$match[1]}.svg" );
		$svg  = is_readable( $file ) ? trim( (string) file_get_contents( $file ) ) : '';
		return $svg ? preg_replace_callback( '#<img[^>]*>#', static fn() => str_replace( '<svg ', '<svg aria-hidden="true" focusable="false" ', $svg ), $html, 1 ) : $html;
	}

	$photographs = array(
		'local__potter' => '(min-width: 900px) 62vw, 100vw',
		'local__vat'    => '(min-width: 900px) 42vw, 86vw',
		'local__studio' => '(min-width: 900px) 34vw, 70vw',
	);
	$tags = new WP_HTML_Tag_Processor( $html );
	if ( ! $tags->next_tag( 'img' ) ) {
		return $html;
	}
	$photograph = array_intersect( $classes, array_keys( $photographs ) );
	if ( $photograph ) {
		$tags->set_attribute( 'sizes', $photographs[ reset( $photograph ) ] );
		return $tags->get_updated_html();
	}
	if ( ! array_intersect( $classes, array( 'film', 'film-end' ) ) ) {
		return $html;
	}

	// Stills: one file for phones, one for larger screens. The address is built afresh, so it
	// stays right after the website moves to another domain or to HTTPS.
	if ( preg_match( '#/assets/film/([a-z-]+\.webp)$#', (string) $tags->get_attribute( 'src' ), $still ) ) {
		$source = get_theme_file_uri( "assets/film/{$still[1]}" );
		$tags->set_attribute( 'src', $source );
		$tags->set_attribute( 'srcset', str_replace( '.webp', '-small.webp', $source ) . ' 960w, ' . $source . ' 1600w' );
		$tags->set_attribute( 'sizes', in_array( 'film--consultation', $classes, true ) ? '(min-width: 900px) 64vw, 100vw' : 'max(100vw, 120vh)' );
		$tags->set_attribute( 'width', '1600' );
		$tags->set_attribute( 'height', '900' );
	}
	$opening = in_array( 'film--growth', $classes, true );
	$tags->set_attribute( 'decoding', 'async' );
	$tags->set_attribute( 'fetchpriority', $opening ? 'high' : 'low' );
	if ( $opening ) {
		$tags->remove_attribute( 'loading' );
	} else {
		$tags->set_attribute( 'loading', 'lazy' );
	}
	$html = $tags->get_updated_html();

	$films = wp_json_file_decode( get_theme_file_path( 'assets/film/films.json' ), array( 'associative' => true ) );
	foreach ( $films ?: array() as $name => $files ) {
		if ( in_array( "film--{$name}", $classes, true ) ) {
			$video = sprintf(
				'<video class="film__video" data-large="%s" data-small="%s" preload="none" muted playsinline disablepictureinpicture tabindex="-1" aria-hidden="true"></video>',
				esc_url( suscipio_film_url( $files['large'] ) ),
				esc_url( suscipio_film_url( $files['small'] ) )
			);
			$html = str_replace( '</figure>', $video . '</figure>', $html );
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
