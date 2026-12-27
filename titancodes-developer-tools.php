<?php
/**
 * Plugin Name: Titan Codes Developer Tools
 * Description: Browser tools for JSON, spreadsheets, YAML and HTML/CSS/JavaScript. No input uploads or signup.
 * Version: 1.2.0
 * Author: Titan Codes
 * Author URI: https://titancodes.com/
 * License: GPL-2.0-or-later
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Text Domain: titancodes-tools
 */
if (!defined('ABSPATH')) { exit; }
define('TCDT_VERSION', '1.2.0');
define('TCDT_DIR', plugin_dir_path(__FILE__));
define('TCDT_URL', plugin_dir_url(__FILE__));

function tcdt_page_definitions() {
    return array(
        'tools' => array('Free Developer Tools', '[tc_tools_hub]', 'Free Developer Tools | Titan Codes', 'Free developer tools from Titan Codes. Convert JSON to Excel or experiment with HTML, CSS and JavaScript directly in your browser.'),
        'json-to-excel' => array('JSON to Excel Converter', '[tc_json_to_excel]', 'JSON to Excel Converter — Free & Private | Titan Codes', 'Convert flat or nested JSON to XLSX or CSV. Preview, select and reorder columns. Free browser processing with no file upload to our server.'),
        'csv-to-json' => array('CSV and Excel to JSON Converter', '[tc_csv_to_json]', 'CSV & Excel to JSON Converter — Free & Private | Titan Codes', 'Convert CSV or one Excel worksheet to JSON locally. Edit headers, preserve text, preview records and download JSON with no signup or server upload.'),
        'yaml-to-json' => array('YAML to JSON Converter and Validator', '[tc_yaml_to_json]', 'YAML to JSON & JSON to YAML Converter | Titan Codes', 'Validate, format and convert YAML and JSON in your browser. Clear syntax errors, free downloads and no signup or input upload.'),
        'docker-compose-environment' => array('Docker Environment Explorer', '[tc_docker_environment]', 'Docker Compose Environment Explorer — Free Tool | Titan Codes', 'Explore Docker Compose variable interpolation and environment overrides from supplied files. Browser-only analysis, masked values and no signup.'),
        'cron-builder' => array('Cron Builder and Explainer', '[tc_cron_builder]', 'Cron Builder & Explainer — Timezone Run Preview | Titan Codes', 'Build and explain five-field cron schedules. Preview the next ten runs in a selected timezone, copy expressions and download results for free.'),
        'html-editor' => array('Online HTML Editor', '[tc_html_editor]', 'Online HTML, CSS & JavaScript Editor | Titan Codes', 'Write HTML, CSS and JavaScript with an isolated preview. Run, copy and download your work. Free browser-based editor with no registration.'),
    );
}

function tcdt_activate() {
    $created = array();
    $parent_id = 0;
    foreach (tcdt_page_definitions() as $slug => $def) {
        if ('tools' !== $slug && !$parent_id) { $created[$slug] = 0; continue; }
        $path = 'tools' === $slug ? 'tools' : 'tools/' . $slug;
        $existing = get_page_by_path($path);
        if ($existing && !has_shortcode($existing->post_content, trim($def[1], '[]'))) {
            $created[$slug] = 0; // Never replace an existing unrelated page.
            continue;
        }
        $id = $existing ? $existing->ID : wp_insert_post(array('post_title' => $def[0], 'post_name' => $slug, 'post_content' => $def[1], 'post_type' => 'page', 'post_status' => 'publish', 'post_parent' => 'tools' === $slug ? 0 : $parent_id), true);
        if (is_wp_error($id) || !$id) { $created[$slug] = 0; continue; }
        $created[$slug] = (int) $id;
        if ('tools' === $slug) { $parent_id = (int) $id; }
        foreach (array('rank_math_title' => $def[2], 'rank_math_description' => $def[3], '_tc_meta_title' => $def[2], '_tc_meta_description' => $def[3]) as $key => $value) {
            if (!metadata_exists('post', $id, $key)) { add_post_meta($id, $key, $value, true); }
        }
    }
    update_option('tcdt_pages', $created, false);
    $locations = get_nav_menu_locations();
    $menu_id = isset($locations['primary']) ? $locations['primary'] : 0;
    if ($menu_id && $parent_id) {
        $found = false;
        foreach ((array) wp_get_nav_menu_items($menu_id) as $item) { if ((int) $item->object_id === $parent_id) { $found = true; } }
        if (!$found) { wp_update_nav_menu_item($menu_id, 0, array('menu-item-title' => 'Tools', 'menu-item-object-id' => $parent_id, 'menu-item-object' => 'page', 'menu-item-type' => 'post_type', 'menu-item-status' => 'publish')); }
    }
    update_option('tcdt_installed_version', TCDT_VERSION, false);
    flush_rewrite_rules(false);
}
register_activation_hook(__FILE__, 'tcdt_activate');
add_action('admin_init', function () { if (current_user_can('manage_options') && get_option('tcdt_installed_version') !== TCDT_VERSION) { tcdt_activate(); } });

function tcdt_kind() {
    if (!is_singular('page')) { return ''; }
    $post = get_post();
    if (!$post) { return ''; }
    foreach (array('hub' => 'tc_tools_hub', 'json' => 'tc_json_to_excel', 'html' => 'tc_html_editor', 'import' => 'tc_csv_to_json', 'yaml' => 'tc_yaml_to_json', 'docker' => 'tc_docker_environment', 'cron' => 'tc_cron_builder') as $kind => $shortcode) {
        if (has_shortcode($post->post_content, $shortcode)) { return $kind; }
    }
    return '';
}
function tcdt_assets() {
    $kind = tcdt_kind();
    if (!$kind) { return; }
    wp_enqueue_style('tcdt-tools', TCDT_URL . 'assets/tools.css', array(), TCDT_VERSION);
    if ('hub' === $kind) { return; }
    if (in_array($kind, array('docker', 'cron'), true)) {
        wp_enqueue_script('tcdt-cloud', TCDT_URL . 'assets/cloud-tools.js', array(), TCDT_VERSION, true);
    } elseif (in_array($kind, array('import', 'yaml'), true)) {
        wp_enqueue_script('tcdt-companions', TCDT_URL . 'assets/companions.js', array(), TCDT_VERSION, true);
    } elseif ('html' === $kind) {
        wp_enqueue_style('tcdt-codemirror', TCDT_URL . 'assets/vendor/codemirror.css', array(), '5.65.21');
        wp_enqueue_script('tcdt-codemirror', TCDT_URL . 'assets/vendor/codemirror.js', array(), '5.65.21', true);
        $deps = array('tcdt-codemirror');
        foreach (array('xml', 'javascript', 'css', 'htmlmixed') as $mode) {
            wp_enqueue_script('tcdt-cm-' . $mode, TCDT_URL . 'assets/vendor/' . $mode . '.js', array('tcdt-codemirror'), '5.65.21', true);
            $deps[] = 'tcdt-cm-' . $mode;
        }
        wp_enqueue_script('tcdt-editor', TCDT_URL . 'assets/editor.js', $deps, TCDT_VERSION, true);
    } else {
        wp_enqueue_script('tcdt-converter', TCDT_URL . 'assets/converter.js', array(), TCDT_VERSION, true);
    }
}
add_action('wp_enqueue_scripts', 'tcdt_assets', 20);
// srcdoc previews need no network frame navigation. Block redirects out of them.
add_action('template_redirect', function () {
    if ('html' === tcdt_kind() && !headers_sent()) { header("Content-Security-Policy: frame-src 'none'; object-src 'none'"); }
}, 1);
add_filter('template_include', function ($template) { return tcdt_kind() ? TCDT_DIR . 'tool-page.php' : $template; }, 99);
add_filter('body_class', function ($classes) { if (tcdt_kind()) { $classes[] = 'tc-tool-page'; } return $classes; });

function tcdt_render($kind) {
    ob_start();
    include TCDT_DIR . 'views/' . $kind . '.php';
    return ob_get_clean();
}
add_shortcode('tc_tools_hub', function () { return tcdt_render('hub'); });
add_shortcode('tc_json_to_excel', function () { return tcdt_render('json'); });
add_shortcode('tc_csv_to_json', function () { return tcdt_render('import'); });
add_shortcode('tc_yaml_to_json', function () { return tcdt_render('yaml'); });
add_shortcode('tc_docker_environment', function () { return tcdt_render('docker'); });
add_shortcode('tc_cron_builder', function () { return tcdt_render('cron'); });
add_shortcode('tc_html_editor', function () { return tcdt_render('html'); });

add_action('admin_notices', function () {
    if (!current_user_can('manage_options')) { return; }
    $pages = get_option('tcdt_pages', array());
    if (in_array(0, $pages, true)) { echo '<div class="notice notice-warning"><p>Titan Codes Tools: an existing page conflicted with a tool URL and was left untouched. Check the Tools pages before linking them.</p></div>'; }
});
