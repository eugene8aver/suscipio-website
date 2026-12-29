<?php
/**
 * Plugin Name: Suscipio Site
 * Description: Consultation form, search metadata and starter content for the Suscipio Consulting Inc. website. Works with any theme.
 * Version: 2.0.0
 * Requires at least: 6.7
 * Requires PHP: 8.1
 * Author: Suscipio Consulting Inc.
 * License: GPL-2.0-or-later
 * Text Domain: suscipio-site
 *
 * @package SuscipioSite
 */

namespace Suscipio\Site;

defined( 'ABSPATH' ) || exit;

const VERSION = '2.0.0';
const DIR     = __DIR__;

require_once DIR . '/includes/form.php';
require_once DIR . '/includes/settings.php';
require_once DIR . '/includes/seo.php';
require_once DIR . '/includes/starter-content.php';

add_action( 'init', __NAMESPACE__ . '\\Form\\register_block' );
add_action( 'template_redirect', __NAMESPACE__ . '\\Form\\handle_request', 1 );
