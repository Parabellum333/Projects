const express = require('express');
const router = express.Router();

module.exports = function(db, authMiddleware) {
  // Webhook handler for Shopify events
  router.post('/shopify/:topic', async (req, res) => {
    const topic = req.params.topic;
    const shopDomain = req.get('X-Shopify-Shop-Domain');
    
    console.log(`Received webhook: ${topic} from ${shopDomain}`);

    try {
      const shop = db.getShopByDomain(shopDomain);
      
      if (!shop) {
        console.log(`Shop ${shopDomain} not found`);
        return res.status(404).json({ error: 'Shop not found' });
      }

      const webhookData = req.body;

      switch (topic) {
        case 'products/update':
          await handleProductUpdate(db, shop, webhookData);
          break;
        
        case 'inventory_levels/update':
          await handleInventoryUpdate(db, shop, webhookData);
          break;
        
        default:
          console.log(`Unhandled webhook topic: ${topic}`);
      }

      res.status(200).json({ success: true });
    } catch (error) {
      console.error('Webhook processing error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};

async function handleProductUpdate(db, shop, productData) {
  console.log(`Processing product update for shop ${shop.shop_domain}`);
  
  // Find the product in our database
  const localProduct = db.getProductById(productData.id);
  
  if (localProduct) {
    // Update local record if needed
    db.updateProduct(localProduct.id, {
      last_synced_at: new Date().toISOString()
    });
  }
}

async function handleInventoryUpdate(db, shop, inventoryData) {
  console.log(`Processing inventory update for shop ${shop.shop_domain}`);
  
  // Log the inventory change
  db.logImportHistory(
    shop.id,
    null,
    'inventory_webhook',
    'success',
    `Inventory updated: ${JSON.stringify(inventoryData)}`
  );
}
