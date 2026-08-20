require('dotenv').config();
const { shopifyApi } = require('@shopify/shopify-api');

const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY || 'placeholder_key',
  apiSecretKey: process.env.SHOPIFY_API_SECRET || 'placeholder_secret',
  scopes: (process.env.SHOPIFY_SCOPES || 'read_orders,read_products,write_script_tags').split(','),
  hostName: process.env.SHOPIFY_HOST_NAME || 'localhost:3000',
  apiVersion: '2024-07',
  isEmbeddedApp: false,
});

module.exports = shopify;
