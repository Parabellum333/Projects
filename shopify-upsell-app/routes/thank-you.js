/**
 * Rute pentru pagina de "Mulțumim" post-cumpărare
 * Afișează produsele recomandate și permite adăugarea la comandă
 */

const express = require('express');
const axios = require('axios');
const router = express.Router();

const db = require('../models/database');

/**
 * Pagina de mulțumire personalizată
 * Aceasta este pagina care va fi afișată după o comandă
 */
router.get('/', async (req, res) => {
  try {
    // Obținem parametrii din URL (Shopify trimite order_id și alți parametri)
    const { order_id, order_name, total_price, currency } = req.query;

    if (!order_id) {
      return res.status(400).send('Order ID este necesar');
    }

    // Obținem shop-ul din sesiune sau din query params
    let shop = req.session.shopifyShop || req.query.shop;
    
    if (!shop) {
      // Dacă nu avem shop în sesiune, încercăm să-l obținem din baza de date
      const shopData = db.getShopByOrderId(order_id);
      if (shopData) {
        shop = shopData.shop;
      } else {
        return res.status(400).send('Shop-ul nu a fost găsit');
      }
    }

    // Obținem configurația pentru acest shop
    const config = db.getConfig(shop) || {
      title: 'Mulțumim pentru comandă!',
      subtitle: 'Profitați de această ofertă specială',
      timerMinutes: 5,
      products: []
    };

    // Dacă nu avem token în sesiune, încercăm să-l obținem din DB
    let accessToken = req.session?.shopifyAccessToken;
    if (!accessToken) {
      const shopData = db.getShop(shop);
      if (shopData) {
        accessToken = shopData.accessToken;
      }
    }

    // Obținem detaliile produselor recomandate
    let recommendedProducts = [];
    
    if (config.products && config.products.length > 0 && accessToken) {
      // Obținem detaliile fiecărui produs
      for (const productId of config.products) {
        try {
          const response = await axios.get(
            `https://${shop}/admin/api/2023-10/products/${productId}.json`,
            {
              headers: {
                'X-Shopify-Access-Token': accessToken,
                'Content-Type': 'application/json'
              }
            }
          );
          
          if (response.data.product) {
            const product = response.data.product;
            // Selectăm prima variantă disponibilă
            const variant = product.variants?.[0];
            
            recommendedProducts.push({
              id: product.id,
              title: product.title,
              price: variant?.price || '0.00',
              image: product.images?.[0]?.src || null,
              variantId: variant?.id,
              available: variant?.available_inventory !== false
            });
          }
        } catch (error) {
          console.error(`Eroare la obținerea produsului ${productId}:`, error.message);
        }
      }
    }

    // Randăm pagina de mulțumire
    res.render('thank-you', {
      title: config.title,
      subtitle: config.subtitle,
      timerMinutes: config.timerMinutes,
      products: recommendedProducts,
      orderName: order_name || 'Comanda ta',
      totalPrice: total_price || '0.00',
      currency: currency || 'USD',
      shop: shop,
      accessToken: accessToken // Necesitar pentru API calls din frontend
    });

  } catch (error) {
    console.error('Eroare la încărcarea paginii de mulțumire:', error.message);
    res.status(500).send('Eroare la încărcarea paginii');
  }
});

module.exports = router;
