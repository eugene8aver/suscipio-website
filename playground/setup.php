<?php
/**
 * Demonstration setup, run once by the Playground Blueprint.
 *
 * Installs the same starter content a production site would use, then applies
 * the settings that only make sense for a public demonstration.
 */
require_once '/wordpress/wp-load.php';

$admin_id = (int) get_users( array( 'role' => 'administrator', 'number' => 1, 'fields' => 'ID' ) )[0];
if ( ! defined( 'SUSCIPIO_LOCAL_LOGIN' ) ) {
	wp_set_password( wp_generate_password( 40 ), $admin_id ); // Replace Playground's well-known default password.
}
wp_set_current_user( $admin_id );

// Remove WordPress's sample post, page and comment.
foreach ( array( 'hello-world' => 'post', 'sample-page' => 'page' ) as $slug => $type ) {
	$sample = get_page_by_path( $slug, OBJECT, $type );
	if ( $sample ) {
		wp_delete_post( $sample->ID, true );
	}
}

$wp_rewrite = $GLOBALS['wp_rewrite'];
$wp_rewrite->set_permalink_structure( '/%postname%/' );

$result = Suscipio\Site\StarterContent\install();
if ( is_wp_error( $result ) ) {
	throw new Exception( 'Suscipio setup failed: ' . $result->get_error_message() );
}

update_option( 'blog_public', '0' );                                             // Keep the demonstration out of search engines.
update_option( 'suscipio_form', array( 'mode' => 'demo', 'recipient' => '' ) );  // Nothing is sent or stored.
flush_rewrite_rules();
echo wp_json_encode( $result );
