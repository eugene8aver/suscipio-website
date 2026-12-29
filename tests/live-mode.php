<?php
/**
 * Live delivery, tested with email captured in memory. Nothing leaves this process.
 */
require_once '/wordpress/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/template.php'; // Settings messages.

use Suscipio\Site\Form;

$sent   = array();
$result = array();
$accept = true;
add_filter( 'pre_wp_mail', function ( $short, $mail ) use ( &$sent, &$accept ) { $sent[] = $mail; return $accept; }, 10, 2 );
$check = function ( string $name, bool $ok, $detail = '' ) use ( &$result ) { $result[] = array( 'name' => $name, 'ok' => $ok, 'detail' => $ok ? '' : $detail ); };
$send  = function ( array $change = array() ) {
	return Form\process( array_merge( array( 'suscipio_consultation' => wp_create_nonce( Form\NONCE_ACTION ), 'sc_website' => '', 'sc_name' => 'Test Person', 'sc_business' => 'Test Bakery', 'sc_email' => 'visitor@example.com', 'sc_service' => 'controllership', 'sc_message' => "Line one\nLine two" ), $change ) );
};
$_SERVER['REMOTE_ADDR'] = '192.0.2.1';
$rows = static fn() => (int) $GLOBALS['wpdb']->get_var( "SELECT COUNT(*) FROM {$GLOBALS['wpdb']->posts}" );
$before = $rows();

$r = $send();
$check( 'demonstration mode sends no email', $r['ok'] && 'demo' === $r['mode'] && ! $sent, $r );

update_option( 'suscipio_form', array( 'mode' => 'live', 'recipient' => 'not-an-address' ) );
$r = $send();
$check( 'live mode without a valid recipient falls back to demonstration', 'demo' === $r['mode'] && ! $sent, $r );

update_option( 'suscipio_form', array( 'mode' => 'live', 'recipient' => 'owner@example.com' ) );
$r = $send();
$check( 'live mode sends exactly one email to the configured recipient', $r['ok'] && 'live' === $r['mode'] && 1 === count( $sent ) && 'owner@example.com' === $sent[0]['to'], array( $r, $sent ) );
$check( 'the email contains every field and a reply address', str_contains( $sent[0]['message'], 'Test Bakery' ) && str_contains( $sent[0]['message'], 'Controllership' ) && str_contains( $sent[0]['message'], "Line one\nLine two" ) && in_array( 'Reply-To: Test Person <visitor@example.com>', $sent[0]['headers'], true ), $sent[0] );

$sent = array();
$r    = $send( array( 'sc_name' => "Eve\r\nBcc: victim@example.com", 'sc_business' => "Shop\r\nBcc: victim@example.com" ) );
$head = implode( '', array_merge( array( $sent[0]['subject'] ?? "\n" ), $sent[0]['headers'] ?? array() ) );
$check( 'line breaks cannot add email headers', 1 === count( $sent ) && ! preg_match( '/[\r\n]/', $head ) && 2 === count( $sent[0]['headers'] ), $sent );

$sent = array();
$r    = $send( array( 'sc_email' => "a@example.com\r\nBcc: victim@example.com" ) );
$check( 'an address with a line break is refused', 422 === $r['status'] && ! $sent, $r );
$r = $send( array( 'sc_name' => array( 'x' ), 'sc_message' => array() ) );
$check( 'array input is refused without an error', 422 === $r['status'] && ! $sent, $r );
$r = $send( array( 'sc_website' => 'x' ) );
$check( 'the hidden trap field stops bots', 400 === $r['status'] && ! $sent, $r );
$r = $send( array( 'suscipio_consultation' => 'forged' ) );
$check( 'a forged token is refused', 403 === $r['status'] && ! $sent, $r );

$_SERVER['REMOTE_ADDR'] = '192.0.2.2';
$statuses = array();
for ( $i = 0; $i < 7; $i++ ) { $statuses[] = $send()['status']; }
$check( 'a sixth request within 15 minutes is refused', array( 200, 200, 200, 200, 200, 429, 429 ) === $statuses && 5 === count( $sent ), $statuses );
$_SERVER['REMOTE_ADDR'] = '192.0.2.3';
$check( 'other visitors are not affected', 200 === $send()['status'] );

$accept = false;
$r      = $send();
$check( 'a mail failure is reported as a failure', 502 === $r['status'] && ! $r['ok'] && str_contains( $r['message'], 'was not sent' ), $r );
$check( 'nothing is stored in the content database', $before === $rows() );

$admin = Suscipio\Site\Settings\sanitize( array( 'mode' => 'live', 'recipient' => 'bad' ) );
$check( 'settings refuse to go live without a valid address', 'demo' === $admin['mode'], $admin );

$check( 'the well-known Playground password does not open the administrator account', is_wp_error( wp_authenticate( 'admin', 'password' ) ) );

$secure = static fn( $url ) => set_url_scheme( $url, 'https' );
add_filter( 'home_url', $secure );
$hero = Suscipio\Site\StarterContent\pattern_content( 'suscipio/hero' );
remove_filter( 'home_url', $secure );
$check( 'on an HTTPS website, setup stores HTTPS addresses for pictures', str_contains( $hero, 'src="https://' ) && ! str_contains( $hero, 'src="http://' ), substr( $hero, 0, 900 ) );

$again = Suscipio\Site\StarterContent\install();
$check( 'running setup twice adds nothing and keeps the same pages', $before === $rows() && (int) get_option( 'page_on_front' ) === $again['home'], $again );

file_put_contents( '/out/live-mode.json', wp_json_encode( $result, JSON_PRETTY_PRINT ) );
