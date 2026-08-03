/**
 * Rute API pentru operațiuni cu comenzi și produse
 */

const express = require('express');
const axios = require('axios');
const router = express.Router();

const db = require('../models/database');

/**
 * Adaugă un produs la comanda existentă (upsell)
 * Folosește Shopify Draft Order API sau Order Update API
 */
router.post('/add-to-order', async (req, res) => {
  try {
    const { orderId, productId, variantId, quantity = 1 } = req.body;
    const shop = req.session.shopifyShop;
    const accessToken = req.session.shopifyAccessToken;

    if (!orderId || !productId || !variantId) {
      return res.status(400).json({ 
        error: 'orderId, productId și variantId sunt necesare' 
      });
    }

    // Obținem detaliile variantei pentru preț
    const variantResponse = await axios.get(
      `https://${shop}/admin/api/2023-10/variants/${variantId}.json`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        }
      }
    );

    const variant = variantResponse.data.variant;
    
    // Obținem comanda existentă
    const orderResponse = await axios.get(
      `https://${shop}/admin/api/2023-10/orders/${orderId}.json`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        }
      }
    );

    const order = orderResponse.data.order;

    // Creăm o draft order cu produsul adițional
    const draftOrderData = {
      draft_order: {
        line_items: [
          {
            variant_id: variantId,
            quantity: parseInt(quantity),
            price: variant.price
          }
        ],
        send_invoice: false,
        use_default_payment_term: false
      }
    };

    const draftOrderResponse = await axios.post(
      `https://${shop}/admin/api/2023-10/draft_orders.json`,
      draftOrderData,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        }
      }
    );

    const draftOrder = draftOrderResponse.data.draft_order;

    // Alternativă: Pentru shops cu One-Page Checkout activat,
    // putem crea o comandă separată care va fi linkată
    
    // Înregistrăm statistica upsell
    db.recordUpsell({
      shop: shop,
      originalOrderId: orderId,
      newDraftOrderId: draftOrder.id,
      productId: productId,
      variantId: variantId,
      quantity: parseInt(quantity),
      price: parseFloat(variant.price),
      totalValue: parseFloat(variant.price) * parseInt(quantity),
      status: 'pending', // Așteaptă confirmarea plății
      createdAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Produsul a fost adăugat ca draft order',
      draftOrderId: draftOrder.id,
      invoiceUrl: draftOrder.invoice_url,
      data: {
        productName: variant.title,
        price: variant.price,
        quantity: parseInt(quantity),
        total: parseFloat(variant.price) * parseInt(quantity)
      }
    });

  } catch (error) {
    console.error('Eroare la adăugarea produsului:', error.response?.data || error.message);
    res.status(500).json({ 
      error: 'Eroare la adăugarea produsului',
      details: error.response?.data?.errors || error.message
    });
  }
});

/**
 * Obține statisticile pentru shop-ul curent
 */
router.get('/stats', async (req, res) => {
  try {
    const shop = req.session.shopifyShop;
    const stats = db.getStats(shop);
    
    res.json({
      success: true,
      stats: stats
    });

  } catch (error) {
    console.error('Eroare la obținerea statisticilor:', error.message);
    res.status(500).json({ error: 'Eroare la obținerea statisticilor' });
  }
});

/**
 * Obține lista de produse din magazin
 */
router.get('/products', async (req, res) => {
  try {
    const shop = req.session.shopifyShop;
    const accessToken = req.session.shopifyAccessToken;

    const response = await axios.get(
      `https://${shop}/admin/api/2023-10/products.json?limit=100`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        }
      }
    );

    const products = response.data.products.map(product => ({
      id: product.id,
      title: product.title,
      price: product.variants?.[0]?.price || '0.00',
      image: product.images?.[0]?.src || null,
      available: product.status === 'active'
    }));

    res.json({
      success: true,
      products: products
    });

  } catch (error) {
    console.error('Eroare la obținerea produselor:', error.message);
    res.status(500).json({ error: 'Eroare la obținerea produselor' });
  }
});

module.exports = router;
