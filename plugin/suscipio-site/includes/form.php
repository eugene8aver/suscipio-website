<?php
/**
 * Consultation form: rendering, validation and delivery.
 *
 * Submissions are never written to the database. In demonstration mode they are
 * validated and then discarded. In live mode they are emailed to one recipient.
 *
 * @package SuscipioSite
 */

namespace Suscipio\Site\Form;

defined( 'ABSPATH' ) || exit;

const NONCE_ACTION = 'suscipio_consultation';
const ANCHOR       = 'consultation';
const RATE_LIMIT   = 5;
const RATE_WINDOW  = 15 * MINUTE_IN_SECONDS;

/**
 * Services offered in the form, keyed by the value used in links.
 */
function services(): array {
	return array(
		'fractional-cfo'      => __( 'Fractional CFO', 'suscipio-site' ),
		'controllership'      => __( 'Controllership', 'suscipio-site' ),
		'erp-implementation'  => __( 'ERP Implementation', 'suscipio-site' ),
		'process-improvement' => __( 'Process Improvement', 'suscipio-site' ),
		'not-sure'            => __( 'Not Sure / General Consultation', 'suscipio-site' ),
	);
}

/**
 * Delivery settings. Anything other than a complete live setup counts as a demonstration.
 */
function settings(): array {
	$saved = wp_parse_args( (array) get_option( 'suscipio_form', array() ), array( 'mode' => 'demo', 'recipient' => '' ) );
	$live  = 'live' === $saved['mode'] && is_email( $saved['recipient'] );
	return array( 'mode' => $live ? 'live' : 'demo', 'recipient' => $live ? $saved['recipient'] : '' );
}

/**
 * Result of a submission made without JavaScript, kept for this request only.
 *
 * @param array|null $set New result.
 */
function current_result( ?array $set = null ): ?array {
	static $result = null;
	if ( null !== $set ) {
		$result = $set;
	}
	return $result;
}

/**
 * Register the block, its assets and its editor script.
 */
function register_block(): void {
	$base = plugins_url( 'blocks/consultation-form/', \Suscipio\Site\DIR . '/suscipio-site.php' );
	wp_register_script( 'suscipio-form-editor', $base . 'editor.js', array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-server-side-render', 'wp-i18n' ), \Suscipio\Site\VERSION, true );
	wp_register_script( 'suscipio-form-view', $base . 'view.js', array(), \Suscipio\Site\VERSION, array( 'strategy' => 'defer', 'in_footer' => true ) );
	wp_register_style( 'suscipio-form', $base . 'style.css', array(), \Suscipio\Site\VERSION );
	register_block_type( \Suscipio\Site\DIR . '/blocks/consultation-form', array( 'render_callback' => __NAMESPACE__ . '\\render' ) );
}

/**
 * Handle a form post before the page renders.
 */
function handle_request(): void {
	// phpcs:ignore WordPress.Security.NonceVerification.Missing -- Verified in process().
	if ( 'POST' !== ( $_SERVER['REQUEST_METHOD'] ?? '' ) || ! isset( $_POST['suscipio_consultation'] ) ) {
		return;
	}
	nocache_headers();
	// phpcs:ignore WordPress.Security.NonceVerification.Missing
	$result = process( wp_unslash( $_POST ) );

	if ( 'fetch' === ( $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '' ) ) {
		unset( $result['values'] );
		wp_send_json( $result, $result['status'] );
	}
	if ( $result['ok'] ) {
		wp_safe_redirect( add_query_arg( 'request', 'received', remove_query_arg( array( 'service', 'request' ) ) ) . '#' . ANCHOR, 303 );
		exit;
	}
	status_header( $result['status'] );
	current_result( $result );
}

/**
 * Validate a submission and, in live mode, deliver it.
 *
 * @param array $input Unslashed request data.
 */
function process( array $input ): array {
	$text   = static fn( string $key ): string => is_string( $input[ $key ] ?? null ) ? $input[ $key ] : '';
	$values = array(
		'sc_name'     => sanitize_text_field( $text( 'sc_name' ) ),
		'sc_business' => sanitize_text_field( $text( 'sc_business' ) ),
		'sc_email'    => sanitize_text_field( $text( 'sc_email' ) ),
		'sc_service'  => sanitize_key( $text( 'sc_service' ) ),
		'sc_message'  => sanitize_textarea_field( $text( 'sc_message' ) ),
	);
	$fail   = static fn( int $status, string $message, array $errors = array() ): array => array(
		'ok'      => false,
		'status'  => $status,
		'message' => $message,
		'errors'  => $errors,
		'values'  => $values,
	);

	if ( ! wp_verify_nonce( $text( 'suscipio_consultation' ), NONCE_ACTION ) ) {
		return $fail( 403, __( 'This page has been open for a while, so the form expired. Reload the page and send your request again.', 'suscipio-site' ) );
	}
	if ( '' !== trim( $text( 'sc_website' ) ) ) {
		return $fail( 400, __( 'We could not accept this submission. Reload the page and try again.', 'suscipio-site' ) );
	}

	$errors = validate( $values );
	if ( $errors ) {
		return $fail( 422, __( 'Check the highlighted fields and send your request again.', 'suscipio-site' ), $errors );
	}

	$settings = settings();
	if ( 'demo' === $settings['mode'] ) {
		return array( 'ok' => true, 'status' => 200, 'mode' => 'demo', 'message' => success_message( 'demo' ) );
	}
	if ( is_rate_limited() ) {
		return $fail( 429, __( 'You have sent several requests in a short time. Wait 15 minutes, then try again.', 'suscipio-site' ) );
	}
	if ( ! deliver( $values, $settings['recipient'] ) ) {
		return $fail( 502, __( 'Your request was not sent because of a problem on our side. Try again in a few minutes.', 'suscipio-site' ) );
	}
	return array( 'ok' => true, 'status' => 200, 'mode' => 'live', 'message' => success_message( 'live' ) );
}

/**
 * Field-level validation.
 *
 * @param array $v Sanitized values.
 */
function validate( array $v ): array {
	$errors = array();
	$length = static fn( string $s ): int => function_exists( 'mb_strlen' ) ? mb_strlen( $s ) : strlen( $s );

	if ( '' === $v['sc_name'] ) {
		$errors['sc_name'] = __( 'Enter your name.', 'suscipio-site' );
	} elseif ( $length( $v['sc_name'] ) > 100 ) {
		$errors['sc_name'] = __( 'Use 100 characters or fewer.', 'suscipio-site' );
	}
	if ( '' === $v['sc_business'] ) {
		$errors['sc_business'] = __( 'Enter your business name.', 'suscipio-site' );
	} elseif ( $length( $v['sc_business'] ) > 150 ) {
		$errors['sc_business'] = __( 'Use 150 characters or fewer.', 'suscipio-site' );
	}
	if ( '' === $v['sc_email'] ) {
		$errors['sc_email'] = __( 'Enter your email address.', 'suscipio-site' );
	} elseif ( $length( $v['sc_email'] ) > 254 || ! is_email( $v['sc_email'] ) ) {
		$errors['sc_email'] = __( 'Enter an email address like you@yourbusiness.com.', 'suscipio-site' );
	}
	if ( ! isset( services()[ $v['sc_service'] ] ) ) {
		$errors['sc_service'] = __( 'Select a service, or choose “Not Sure”.', 'suscipio-site' );
	}
	if ( '' === $v['sc_message'] ) {
		$errors['sc_message'] = __( 'Tell us briefly what you need help with.', 'suscipio-site' );
	} elseif ( $length( $v['sc_message'] ) > 5000 ) {
		$errors['sc_message'] = __( 'Use 5,000 characters or fewer.', 'suscipio-site' );
	}
	return $errors;
}

/**
 * Count live submissions per visitor. Only a salted hash is kept, and it expires.
 */
function is_rate_limited(): bool {
	$key   = 'suscipio_rl_' . substr( hash_hmac( 'sha256', (string) ( $_SERVER['REMOTE_ADDR'] ?? '' ), wp_salt() ), 0, 32 );
	$count = (int) get_transient( $key );
	if ( $count >= RATE_LIMIT ) {
		return true;
	}
	set_transient( $key, $count + 1, RATE_WINDOW );
	return false;
}

/**
 * Email the request. Returns whether WordPress handed it to the mail system.
 *
 * @param array  $v         Validated values.
 * @param string $recipient Address from the plugin settings, never from the visitor.
 */
function deliver( array $v, string $recipient ): bool {
	$one_line = static fn( string $s ): string => trim( preg_replace( '/[\r\n\t<>",;:]+/', ' ', $s ) );
	$body     = implode(
		"\n",
		array(
			'New consultation request from the website',
			'',
			'Name: ' . $v['sc_name'],
			'Business: ' . $v['sc_business'],
			'Email: ' . $v['sc_email'],
			'Service: ' . services()[ $v['sc_service'] ],
			'',
			'Message:',
			$v['sc_message'],
		)
	);
	return wp_mail(
		$recipient,
		'Consultation request: ' . $one_line( $v['sc_business'] ),
		$body,
		array(
			'Content-Type: text/plain; charset=UTF-8',
			'Reply-To: ' . $one_line( $v['sc_name'] ) . ' <' . sanitize_email( $v['sc_email'] ) . '>',
		)
	);
}

/**
 * Confirmation text. The demonstration never claims that anything was sent.
 *
 * @param string $mode demo or live.
 */
function success_message( string $mode ): array {
	return 'live' === $mode
		? array(
			'title' => __( 'Your request is on its way', 'suscipio-site' ),
			'body'  => __( "Thank you. We'll reply within one business day to set up your free, no-pressure conversation.", 'suscipio-site' ),
		)
		: array(
			'title' => __( 'The form works as expected', 'suscipio-site' ),
			'body'  => __( 'This is a demonstration, so your details were checked and then discarded. Nothing was sent or saved. On the live website, this request goes straight to Suscipio.', 'suscipio-site' ),
		);
}

/**
 * Render one labelled field.
 *
 * @param string $name   Field name.
 * @param string $label  Visible label.
 * @param string $control Control HTML with a %s placeholder for shared attributes.
 * @param array  $errors Errors by field.
 */
function field( string $name, string $label, string $control, array $errors, string $modifier = '' ): string {
	$error = $errors[ $name ] ?? '';
	$attrs = sprintf(
		'id="%1$s" name="%1$s" required aria-describedby="%1$s-error"%2$s',
		esc_attr( $name ),
		$error ? ' aria-invalid="true"' : ''
	);
	return sprintf(
		'<div class="cf-field%5$s"><label for="%1$s">%2$s</label>%3$s<p class="cf-error" id="%1$s-error"%6$s>%4$s</p></div>',
		esc_attr( $name ),
		esc_html( $label ),
		sprintf( $control, $attrs ),
		esc_html( $error ),
		esc_attr( $modifier ),
		$error ? '' : ' hidden'
	);
}

/**
 * Render the form block.
 *
 * @param array $attributes Block attributes.
 */
function render( array $attributes ): string {
	$mode     = settings()['mode'];
	$result   = current_result();
	$errors   = $result['errors'] ?? array();
	$values   = $result['values'] ?? array();
	// phpcs:disable WordPress.Security.NonceVerification.Recommended -- Display state only.
	$chosen   = $values['sc_service'] ?? sanitize_key( is_string( $_GET['service'] ?? null ) ? $_GET['service'] : '' );
	$received = ! $result && 'received' === ( $_GET['request'] ?? '' );
	// phpcs:enable
	$v = static fn( string $k ): string => esc_attr( str_replace( '%', '%%', $values[ $k ] ?? '' ) );

	$options = '<option value="">' . esc_html__( 'Select a service', 'suscipio-site' ) . '</option>';
	foreach ( services() as $value => $label ) {
		$options .= sprintf( '<option value="%s"%s>%s</option>', esc_attr( $value ), selected( $chosen, $value, false ), esc_html( $label ) );
	}

	$html = '';
	$demo = '';
	if ( 'demo' === $mode ) {
		$demo = '<p class="cf-demo"><strong>' . esc_html__( 'Demonstration form.', 'suscipio-site' ) . '</strong> ' . esc_html__( 'Try it freely: nothing you enter is sent or saved.', 'suscipio-site' ) . '</p>';
	}

	$status = '';
	if ( $result ) {
		$status = '<div class="cf-status is-error">' . esc_html( $result['message'] ) . '</div>';
	}
	$html .= '<div class="cf-live" role="alert" tabindex="-1">' . $status . '</div>';

	$fields  = field( 'sc_name', __( 'Your Name', 'suscipio-site' ), '<input type="text" %s value="' . $v( 'sc_name' ) . '" placeholder="Jane Smith" autocomplete="name" maxlength="100">', $errors );
	$fields .= field( 'sc_business', __( 'Business Name', 'suscipio-site' ), '<input type="text" %s value="' . $v( 'sc_business' ) . '" placeholder="Smith’s Family Bakery" autocomplete="organization" maxlength="150">', $errors );
	$fields .= field( 'sc_email', __( 'Email Address', 'suscipio-site' ), '<input type="email" %s value="' . $v( 'sc_email' ) . '" placeholder="you@yourbusiness.com" autocomplete="email" inputmode="email" maxlength="254" spellcheck="false" autocapitalize="off">', $errors, ' cf-wide' );
	$fields .= field( 'sc_service', __( 'Which service do you need help with most?', 'suscipio-site' ), '<span class="cf-select"><select %s>' . str_replace( '%', '%%', $options ) . '</select></span>', $errors, ' cf-wide' );
	$fields .= field( 'sc_message', __( 'Message', 'suscipio-site' ), '<textarea %s rows="5" maxlength="5000" placeholder="' . esc_attr__( "Tell us what’s on your mind. What’s the biggest financial headache right now?", 'suscipio-site' ) . '">' . esc_textarea( str_replace( '%', '%%', $values['sc_message'] ?? '' ) ) . '</textarea>', $errors, ' cf-wide' );

	$privacy = get_privacy_policy_url() ?: home_url( '/privacy-policy/' );
	$html   .= sprintf(
		'<form class="cf-form" method="post" action="%1$s" novalidate%2$s>%3$s<div class="cf-trap" aria-hidden="true"><label>%4$s<input type="text" name="sc_website" tabindex="-1" autocomplete="off"></label></div><div class="cf-fields">%5$s</div><button type="submit" class="cf-submit wp-element-button"><span class="cf-submit__label">%6$s</span></button><p class="cf-privacy">%7$s</p>%8$s</form>',
		esc_url( '#' . ANCHOR ),
		$received ? ' hidden' : '',
		wp_nonce_field( NONCE_ACTION, 'suscipio_consultation', true, false ),
		esc_html__( 'Leave this field empty', 'suscipio-site' ),
		$fields,
		esc_html( $attributes['submitLabel'] ?? __( 'Request My Consultation', 'suscipio-site' ) ),
		sprintf(
			/* translators: %s: privacy policy link */
			esc_html__( 'Your information is kept private and is never shared or sold. Read our %s.', 'suscipio-site' ),
			'<a href="' . esc_url( $privacy ) . '">' . esc_html__( 'Privacy Policy', 'suscipio-site' ) . '</a>'
		),
		$demo
	);

	$message = success_message( $mode );
	$html   .= sprintf(
		'<div class="cf-success" tabindex="-1"%s><h3 class="cf-success__title">%s</h3><p class="cf-success__body">%s</p><button type="button" class="cf-again">%s</button></div>',
		$received ? '' : ' hidden',
		esc_html( $message['title'] ),
		esc_html( $message['body'] ),
		esc_html__( 'Fill in the form again', 'suscipio-site' )
	);

	return '<div ' . get_block_wrapper_attributes( array( 'class' => 'consultation-form', 'data-mode' => $mode ) ) . '>' . $html . '</div>';
}
