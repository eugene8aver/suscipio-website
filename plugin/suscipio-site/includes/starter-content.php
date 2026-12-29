<?php
/**
 * Starter content: turns the theme's patterns into editable pages.
 *
 * Runs from Tools → Suscipio Setup, WP-CLI, or the Playground Blueprint. It only
 * adds what is missing, so it never overwrites pages that already exist.
 *
 * @package SuscipioSite
 */

namespace Suscipio\Site\StarterContent;

defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', __NAMESPACE__ . '\\menu' );
add_action( 'admin_post_suscipio_setup', __NAMESPACE__ . '\\handle' );

const HOME_PATTERNS = array( 'suscipio/hero', 'suscipio/services', 'suscipio/why', 'suscipio/local', 'suscipio/consultation' );

const ALT_TEXT = array(
	'cheesemakers-copper-vat'  => 'Two cheesemakers working together lifting cheesecloth from a large copper vat',
	'potter-at-wheel'          => 'A potter in a clay-dusted apron shaping a vessel on the wheel in his studio',
	'studio-owner-on-phone'    => 'A clothing maker taking a call at her laptop, with sketches and garments behind her',
	'suscipio-logo'            => 'Suscipio Consulting Inc.',
	'suscipio-icon'            => 'Suscipio',
	'suscipio-social'          => 'Suscipio Consulting Inc.: financial leadership for local business owners',
);

/**
 * Create pages, media, navigation and site identity.
 *
 * @return array|\WP_Error What was created, or why nothing was.
 */
function install() {
	if ( 'suscipio' !== get_template() ) {
		return new \WP_Error( 'theme', __( 'Activate the Suscipio theme first.', 'suscipio-site' ) );
	}
	$media = install_media();
	if ( is_wp_error( $media ) ) {
		return $media;
	}

	$home    = install_page( 'home', 'Home', array_map( __NAMESPACE__ . '\\pattern_content', HOME_PATTERNS ), $media, 'Suscipio gives local business owners a fractional CFO, controllership, ERP implementation and process improvement in plain English. Request a free consultation.' );
	$privacy = install_page( 'privacy-policy', 'Privacy Policy', array( pattern_content( 'suscipio/privacy-policy' ) ), $media, 'How Suscipio Consulting Inc. handles the information you share when you request a consultation.' );

	update_option( 'show_on_front', 'page' );
	update_option( 'page_on_front', $home );
	update_option( 'wp_page_for_privacy_policy', $privacy );
	update_option( 'blogname', 'Suscipio Consulting Inc.' );
	update_option( 'blogdescription', 'Financial leadership for local business owners' );
	update_option( 'site_icon', $media['suscipio-icon']['id'] );
	update_option( 'suscipio_social_image', $media['suscipio-social']['id'] ?? 0 );
	set_theme_mod( 'custom_logo', $media['suscipio-logo']['id'] );

	return array( 'home' => $home, 'privacy' => $privacy, 'navigation' => install_navigation(), 'media' => count( $media ) );
}

/**
 * Get a registered pattern's block markup.
 *
 * Setup can run outside a web request, where WordPress writes theme addresses with http.
 * They are stored with the website's own scheme instead, or browsers would block them.
 *
 * @param string $slug Pattern slug.
 */
function pattern_content( string $slug ): string {
	$content = trim( \WP_Block_Patterns_Registry::get_instance()->get_registered( $slug )['content'] ?? '' );
	$theme   = get_theme_file_uri();
	return str_replace( $theme, set_url_scheme( $theme, wp_parse_url( home_url(), PHP_URL_SCHEME ) ), $content );
}

/**
 * Create a page unless one with this address already exists.
 *
 * WordPress ships an untouched draft privacy page; that one is replaced.
 *
 * @param string $slug    Page address.
 * @param string $title   Page title.
 * @param array  $content Block markup parts.
 * @param array  $media   Installed media.
 * @param string $excerpt Search description.
 */
function install_page( string $slug, string $title, array $content, array $media, string $excerpt ): int {
	$existing = get_page_by_path( $slug, OBJECT, 'page' );
	if ( ! $existing && 'privacy-policy' === $slug ) {
		$candidate = get_post( (int) get_option( 'wp_page_for_privacy_policy' ) );
		$existing  = $candidate && 'page' === $candidate->post_type ? $candidate : null;
	}
	$untouched = $existing && 'draft' === $existing->post_status && $existing->post_date === $existing->post_modified;
	if ( $existing && ! $untouched ) {
		return (int) $existing->ID;
	}
	return (int) wp_insert_post(
		wp_slash(
			array(
				'ID'             => $untouched ? $existing->ID : 0,
				'post_type'      => 'page',
				'post_status'    => 'publish',
				'post_name'      => $slug,
				'post_title'     => $title,
				'post_excerpt'   => $excerpt,
				'post_content'   => link_media( implode( "\n\n", $content ), $media ),
				'comment_status' => 'closed',
				'ping_status'    => 'closed',
			)
		)
	);
}

/**
 * Point image blocks at the media library so editors can replace them.
 *
 * @param string $content Block markup.
 * @param array  $media   Installed media.
 */
function link_media( string $content, array $media ): string {
	$walk = static function ( array $blocks ) use ( &$walk, $media ): array {
		foreach ( $blocks as &$block ) {
			if ( 'core/image' === $block['blockName'] && preg_match( '#/assets/images/([a-z-]+)-\d+\.webp#', $block['innerHTML'], $m ) && isset( $media[ $m[1] ] ) ) {
				$item                  = $media[ $m[1] ];
				$block['attrs']['id']  = $item['id'];
				$html                  = preg_replace( '#src="[^"]+"#', 'src="' . esc_url( $item['url'] ) . '"', $block['innerHTML'] );
				$html                  = str_replace( '"/></figure>', '" class="wp-image-' . $item['id'] . '"/></figure>', $html );
				$block['innerHTML']    = $html;
				$block['innerContent'] = array( $html );
			}
			$block['innerBlocks'] = $walk( $block['innerBlocks'] );
		}
		return $blocks;
	};
	return serialize_blocks( $walk( parse_blocks( $content ) ) );
}

/**
 * Copy the theme's images into the media library with their ready-made sizes.
 *
 * The sizes are generated at build time, so this needs no image library.
 *
 * @return array|\WP_Error Attachment id and URL by image name.
 */
function install_media() {
	$source   = get_theme_file_path( 'assets/images/' );
	$manifest = json_decode( (string) file_get_contents( $source . 'manifest.json' ), true );
	$uploads  = wp_upload_dir();
	if ( ! $manifest || $uploads['error'] ) {
		return new \WP_Error( 'media', $uploads['error'] ?: __( 'The theme image list could not be read.', 'suscipio-site' ) );
	}
	$installed = array();
	foreach ( $manifest as $name => $files ) {
		$found = get_posts( array( 'post_type' => 'attachment', 'post_status' => 'inherit', 'name' => $name, 'numberposts' => 1, 'fields' => 'ids' ) );
		if ( $found ) {
			$installed[ $name ] = array( 'id' => $found[0], 'url' => wp_get_attachment_url( $found[0] ) );
			continue;
		}
		$full  = $files[ array_key_last( $files ) ];
		$mime  = wp_check_filetype( $full['file'] )['type'];
		$sizes = array();
		foreach ( $files as $file ) {
			if ( ! copy( $source . $file['file'], $uploads['path'] . '/' . $file['file'] ) ) {
				return new \WP_Error( 'media', __( 'An image could not be copied to the uploads folder.', 'suscipio-site' ) );
			}
			if ( $file !== $full ) {
				$key           = ( 'suscipio-icon' === $name ? 'site_icon-' : 'suscipio-' ) . $file['width'];
				$sizes[ $key ] = array( 'file' => $file['file'], 'width' => $file['width'], 'height' => $file['height'], 'mime-type' => $mime, 'filesize' => $file['filesize'] );
			}
		}
		$relative = ltrim( $uploads['subdir'] . '/' . $full['file'], '/' );
		$id       = wp_insert_attachment(
			array( 'post_mime_type' => $mime, 'post_title' => ucfirst( str_replace( '-', ' ', $name ) ), 'post_name' => $name, 'post_status' => 'inherit', 'guid' => $uploads['url'] . '/' . $full['file'] ),
			$uploads['path'] . '/' . $full['file']
		);
		wp_update_attachment_metadata( $id, array( 'width' => $full['width'], 'height' => $full['height'], 'file' => $relative, 'filesize' => $full['filesize'], 'sizes' => $sizes, 'image_meta' => array() ) );
		update_post_meta( $id, '_wp_attachment_image_alt', ALT_TEXT[ $name ] ?? '' );
		$installed[ $name ] = array( 'id' => $id, 'url' => wp_get_attachment_url( $id ) );
	}
	return $installed;
}

/**
 * Create the header menu as native WordPress navigation.
 */
function install_navigation(): int {
	$existing = get_posts( array( 'post_type' => 'wp_navigation', 'name' => 'main-navigation', 'post_status' => 'publish', 'numberposts' => 1, 'fields' => 'ids' ) );
	if ( $existing ) {
		return (int) $existing[0];
	}
	$link  = static fn( string $label, string $path, string $css = '' ): string => get_comment_delimited_block_content(
		'core/navigation-link',
		array_filter( array( 'label' => $label, 'url' => home_url( $path ), 'kind' => 'custom', 'isTopLevelLink' => true, 'className' => $css ) ),
		''
	);
	$links = array(
		$link( 'Services', '/#services' ),
		$link( 'Why Us', '/#why-us' ),
		$link( 'Contact', '/#consultation' ),
		$link( 'Get a Free Consultation', '/?service=not-sure#consultation', 'nav-cta' ),
	);
	return (int) wp_insert_post( wp_slash( array( 'post_type' => 'wp_navigation', 'post_status' => 'publish', 'post_name' => 'main-navigation', 'post_title' => 'Main navigation', 'post_content' => implode( "\n\n", $links ) ) ) );
}

/**
 * Add Tools → Suscipio Setup.
 */
function menu(): void {
	add_management_page( __( 'Suscipio Setup', 'suscipio-site' ), __( 'Suscipio Setup', 'suscipio-site' ), 'manage_options', 'suscipio-setup', __NAMESPACE__ . '\\page' );
}

/**
 * Print the setup page.
 */
function page(): void {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Display only.
	$notice = sanitize_text_field( wp_unslash( $_GET['suscipio'] ?? '' ) );
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Suscipio Setup', 'suscipio-site' ); ?></h1>
		<?php if ( $notice ) : ?>
			<div class="notice notice-info"><p><?php echo esc_html( $notice ); ?></p></div>
		<?php endif; ?>
		<p><?php esc_html_e( 'Adds the homepage, the privacy policy draft, images, logo and navigation. Pages that already exist are left as they are.', 'suscipio-site' ); ?></p>
		<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
			<input type="hidden" name="action" value="suscipio_setup">
			<?php wp_nonce_field( 'suscipio_setup' ); ?>
			<?php submit_button( __( 'Add starter content', 'suscipio-site' ) ); ?>
		</form>
	</div>
	<?php
}

/**
 * Handle the setup button.
 */
function handle(): void {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You do not have permission to do this.', 'suscipio-site' ), 403 );
	}
	check_admin_referer( 'suscipio_setup' );
	$result  = install();
	$message = is_wp_error( $result ) ? $result->get_error_message() : __( 'Starter content is in place.', 'suscipio-site' );
	wp_safe_redirect( add_query_arg( 'suscipio', rawurlencode( $message ), admin_url( 'tools.php?page=suscipio-setup' ) ) );
	exit;
}
