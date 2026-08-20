const express = require('express');
const router = express.Router();
const Cart = require('../models/cart');
const Shop = require('../models/shop');

// Webhook to receive cart updates from Shopify
router.post('/cart/update', async (req, res) => {
  try {
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    const cartData = req.body;

    console.log('Received cart update webhook from:', shopDomain);
    console.log('Cart data:', JSON.stringify(cartData, null, 2));

    if (!shopDomain) {
      return res.status(400).send('Missing shop domain');
    }

    // Find the shop in database
    const shop = await Shop.findByDomain(shopDomain);
    
    if (!shop) {
      console.log('Shop not found in database:', shopDomain);
      return res.status(404).send('Shop not registered');
    }

    // Check if cart has customer email (potential abandoned cart)
    if (cartData.email || (cartData.customer && cartData.customer.email)) {
      // Store/update cart in database
      await Cart.create(shop.id, cartData);
      console.log('Cart saved:', cartData.id);
    } else {
      console.log('Cart has no customer email, skipping:', cartData.id);
    }

    // Acknowledge webhook receipt
    res.status(200).send('OK');
  } catch (error) {
    console.error('Error processing cart webhook:', error);
    res.status(500).send('Error processing webhook');
  }
});

// Webhook for order creation (to mark carts as recovered)
router.post('/orders/create', async (req, res) => {
  try {
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    const orderData = req.body;

    console.log('Received order create webhook from:', shopDomain);

    if (!shopDomain || !orderData.cart_token) {
      return res.status(400).send('Missing required data');
    }

    const shop = await Shop.findByDomain(shopDomain);
    
    if (!shop) {
      return res.status(404).send('Shop not registered');
    }

    // Try to find the cart by cart_token
    const db = require('../models/database');
    db.get(
      'SELECT * FROM carts WHERE shop_id = ? AND cart_id = ?',
      [shop.id, orderData.cart_token],
      async (err, cart) => {
        if (err) {
          console.error('Error finding cart:', err);
          return res.status(500).send('Error processing order');
        }

        if (cart) {
          // Mark cart as recovered
          await Cart.updateStatus(cart.id, 'recovered');
          console.log('Cart marked as recovered:', cart.id);
        }

        res.status(200).send('OK');
      }
    );
  } catch (error) {
    console.error('Error processing order webhook:', error);
    res.status(500).send('Error processing webhook');
  }
});

module.exports = router;
