<?php
/**
 * Cod personalizat WooCommerce pentru magazinul de accesorii tech din Moldova
 * Adaugă acest cod în functions.php al child theme-ului tău
 */

// 1. Schimbă textul buton "Adaugă în coș" pentru produsele cu stoc limitat
add_filter('woocommerce_product_add_to_cart_text', 'custom_add_to_cart_text');
add_filter('woocommerce_product_single_add_to_cart_text', 'custom_add_to_cart_text');

function custom_add_to_cart_text() {
    return __('Cumpără Acum', 'woocommerce');
}

// 2. Adaugă mesaj personalizat pentru livrare în Moldova
add_action('woocommerce_before_checkout_form', 'moldova_shipping_notice');

function moldova_shipping_notice() {
    echo '<div class="woocommerce-message" style="background-color: #f0f0f1; border-left-color: #7f54b3;">';
    echo '🚚 <strong>Livrare rapidă în toată Moldova!</strong> Comenzi peste 500 MDL = Livrare Gratuită.';
    echo '</div>';
}

// 3. Personalizează câmpurile de checkout pentru Moldova
add_filter('woocommerce_checkout_fields', 'custom_moldova_checkout_fields');

function custom_moldova_checkout_fields($fields) {
    // Modifică eticheta pentru județ/localitate
    $fields['billing']['billing_state']['label'] = 'Localitatea';
    $fields['billing']['billing_state']['placeholder'] = 'Ex: Chișinău, Bălți, etc.';
    
    // Adaugă câmp opțional pentru punct de reper
    $fields['billing']['billing_landmark'] = array(
        'label' => 'Punct de reper (opțional)',
        'placeholder' => 'Ex: Lângă blocul X, vis-a-vis de...',
        'required' => false,
        'class' => array('form-row-wide'),
        'priority' => 65,
    );
    
    return $fields;
}

// 4. Setează moneda implicită la MDL și simbolul corect
add_filter('woocommerce_currency', 'set_mdl_currency');
add_filter('woocommerce_currency_symbol', 'set_mdl_currency_symbol', 10, 2);

function set_mdl_currency() {
    return 'MDL';
}

function set_mdl_currency_symbol($currency_symbol, $currency) {
    if ($currency === 'MDL') {
        return 'MDL';
    }
    return $currency_symbol;
}

// 5. Adaugă condiție pentru livrare gratuită peste 500 MDL
add_filter('woocommerce_available_payment_gateways', 'show_cod_for_high_orders');

function show_cod_cod_message($available_gateways) {
    if (!is_admin()) {
        $cart_total = WC()->cart->total;
        if ($cart_total >= 500) {
            echo '<div class="woocommerce-info">Felicitări! Beneficiezi de livrare gratuită pentru comanda ta.</div>';
        }
    }
    return $available_gateways;
}
add_action('woocommerce_review_order_before_payment', 'show_cod_cod_message');

// 6. Mesaj de confirmare comandă personalizat
add_filter('woocommerce_checkout_order_received_message', 'custom_order_received_message');

function custom_order_received_message($message) {
    $message .= '<p>Mulțumim pentru comandă! Vei fi contactat(ă) în maxim 2 ore pentru confirmare.</p>';
    return $message;
}

// 7. Adaugă badge "Nou" sau "Popular" pe produse
add_action('woocommerce_before_shop_loop_item_title', 'custom_product_badge', 10);

function custom_product_badge() {
    global $product;
    
    // Exemplu: Badge pentru produse noi (primele 30 zile)
    $created = strtotime(get_the_date('Y-m-d', $product->get_id()));
    $now = time();
    $days_old = ($now - $created) / (60 * 60 * 24);
    
    if ($days_old < 30) {
        echo '<span class="onsale" style="background-color: #7f54b3;">NOU</span>';
    }
}

// 8. Ascunde prețul pentru utilizatorii neautentificați (opțional)
// Deblochează dacă vrei să afișezi prețurile doar clienților înregistrați
/*
add_action('init', 'hide_prices_non_logged');
function hide_prices_non_logged() {
    if (!is_user_logged_in()) {
        remove_action('woocommerce_after_shop_loop_item_title', 'woocommerce_template_loop_price', 10);
        remove_action('woocommerce_single_product_summary', 'woocommerce_template_single_price', 10);
    }
}
*/

// 9. Adaugă link către WhatsApp pentru suport
add_action('woocommerce_single_product_summary', 'whatsapp_support_button', 25);

function whatsapp_support_button() {
    global $product;
    $phone = '37360000000'; // Înlocuiește cu numărul tău de WhatsApp
    $message = urlencode('Salut! Am o întrebare despre produsul: ' . $product->get_name());
    $url = 'https://wa.me/' . $phone . '?text=' . $message;
    
    echo '<a href="' . esc_url($url) . '" class="button" target="_blank" style="background-color: #25D366; color: white;">';
    echo '📱 Întreabă pe WhatsApp';
    echo '</a>';
}

// 10. Limitează comenzile doar pentru Republica Moldova
add_filter('woocommerce_countries_allowed_countries', 'restrict_to_moldova');

function restrict_to_moldova($countries) {
    return array('MD' => 'Republica Moldova');
}

?>
