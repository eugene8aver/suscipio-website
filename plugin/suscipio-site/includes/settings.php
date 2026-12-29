<?php
/**
 * Settings → Consultation Form.
 *
 * @package SuscipioSite
 */

namespace Suscipio\Site\Settings;

defined( 'ABSPATH' ) || exit;

add_action( 'admin_init', __NAMESPACE__ . '\\register' );
add_action( 'admin_menu', __NAMESPACE__ . '\\menu' );

/**
 * Register the option and its fields.
 */
function register(): void {
	register_setting( 'suscipio_form', 'suscipio_form', array( 'type' => 'array', 'sanitize_callback' => __NAMESPACE__ . '\\sanitize', 'default' => array( 'mode' => 'demo', 'recipient' => '' ) ) );
	if ( function_exists( 'wp_add_privacy_policy_content' ) ) {
		wp_add_privacy_policy_content( 'Suscipio Site', '<p>' . esc_html__( 'The consultation form emails a visitor’s name, business name, email address, chosen service and message to the site owner. The website keeps no copy. A salted hash of the visitor’s IP address is held for 15 minutes to limit repeated submissions.', 'suscipio-site' ) . '</p>' );
	}
}

/**
 * Keep the form in demonstration mode unless a valid recipient is supplied.
 *
 * @param mixed $input Submitted settings.
 */
function sanitize( $input ): array {
	$input     = (array) $input;
	$recipient = sanitize_email( (string) ( $input['recipient'] ?? '' ) );
	$mode      = 'live' === ( $input['mode'] ?? '' ) ? 'live' : 'demo';
	if ( 'live' === $mode && ! is_email( $recipient ) ) {
		add_settings_error( 'suscipio_form', 'recipient', __( 'Enter a valid recipient email address before turning on live delivery. The form is still in demonstration mode.', 'suscipio-site' ) );
		$mode = 'demo';
	}
	return array( 'mode' => $mode, 'recipient' => $recipient );
}

/**
 * Add the settings page.
 */
function menu(): void {
	add_options_page( __( 'Consultation Form', 'suscipio-site' ), __( 'Consultation Form', 'suscipio-site' ), 'manage_options', 'suscipio-form', __NAMESPACE__ . '\\page' );
}

/**
 * Print the settings page.
 */
function page(): void {
	$saved = wp_parse_args( (array) get_option( 'suscipio_form', array() ), array( 'mode' => 'demo', 'recipient' => '' ) );
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Consultation Form', 'suscipio-site' ); ?></h1>
		<form method="post" action="options.php">
			<?php settings_fields( 'suscipio_form' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><?php esc_html_e( 'Delivery', 'suscipio-site' ); ?></th>
					<td><fieldset>
						<legend class="screen-reader-text"><?php esc_html_e( 'Delivery', 'suscipio-site' ); ?></legend>
						<label><input type="radio" name="suscipio_form[mode]" value="demo" <?php checked( $saved['mode'], 'demo' ); ?>> <?php esc_html_e( 'Demonstration: check submissions, then discard them', 'suscipio-site' ); ?></label><br>
						<label><input type="radio" name="suscipio_form[mode]" value="live" <?php checked( $saved['mode'], 'live' ); ?>> <?php esc_html_e( 'Live: email submissions to the address below', 'suscipio-site' ); ?></label>
					</fieldset></td>
				</tr>
				<tr>
					<th scope="row"><label for="suscipio-recipient"><?php esc_html_e( 'Recipient email', 'suscipio-site' ); ?></label></th>
					<td><input type="email" id="suscipio-recipient" class="regular-text" name="suscipio_form[recipient]" value="<?php echo esc_attr( $saved['recipient'] ); ?>">
					<p class="description"><?php esc_html_e( 'Your host must be able to send email. Send yourself a test request after turning on live delivery.', 'suscipio-site' ); ?></p></td>
				</tr>
			</table>
			<?php submit_button(); ?>
		</form>
	</div>
	<?php
}
