const cron = require('node-cron');
const DatabaseService = require('../models/DatabaseService');
const ShopifyService = require('./ShopifyService');
const AliExpressScraperService = require('./AliExpressScraperService');

class SyncService {
  constructor(db) {
    this.db = db;
    this.scraper = new AliExpressScraperService();
  }

  // Start automatic sync jobs
  startSyncJobs() {
    // Sync inventory and prices every 6 hours
    cron.schedule('0 */6 * * *', async () => {
      console.log('Starting scheduled product sync...');
      await this.syncAllProducts();
    });

    // Sync once daily at 2 AM
    cron.schedule('0 2 * * *', async () => {
      console.log('Starting daily full sync...');
      await this.fullSync();
    });

    console.log('Sync jobs scheduled successfully');
  }

  // Sync all products for all shops
  async syncAllProducts() {
    const shops = this.db.getAllShops();
    
    for (const shop of shops) {
      try {
        await this.syncShopProducts(shop);
      } catch (error) {
        console.error(`Error syncing shop ${shop.shop_domain}:`, error.message);
      }
    }
  }

  // Sync products for a specific shop
  async syncShopProducts(shop) {
    const products = this.db.getProductsByShopId(shop.id);
    const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);

    for (const product of products) {
      try {
        if (!product.source_url) {
          continue;
        }

        // Scrape updated data from source
        const scrapedData = await this.scraper.scrapeProduct(product.source_url);
        
        if (!scrapedData.success) {
          console.log(`Failed to scrape product ${product.id}`);
          continue;
        }

        const updates = {};
        let needsUpdate = false;

        // Check if price changed
        const autoPriceSetting = this.db.getSetting(shop.id, 'auto_update_price');
        if (autoPriceSetting === 'true' && scrapedData.data.price !== product.price) {
          updates.price = scrapedData.data.price;
          needsUpdate = true;
        }

        // Check if inventory changed
        const autoInventorySetting = this.db.getSetting(shop.id, 'auto_update_inventory');
        if (autoInventorySetting === 'true' && scrapedData.data.inventory !== product.inventory_quantity) {
          updates.inventory_quantity = scrapedData.data.inventory;
          needsUpdate = true;
        }

        if (needsUpdate) {
          this.db.updateProduct(product.id, updates);
          
          // Update in Shopify if product is published
          if (product.shopify_product_id && product.status === 'active') {
            const shopifyProductData = {
              variants: [{
                id: product.shopify_product_id,
                price: updates.price || product.price,
                inventory_quantity: updates.inventory_quantity || product.inventory_quantity
              }]
            };
            
            await shopifyService.updateProduct(product.shopify_product_id, shopifyProductData);
          }

          this.db.logImportHistory(
            shop.id,
            product.id,
            'sync',
            'success',
            `Updated: ${Object.keys(updates).join(', ')}`
          );

          console.log(`Synced product ${product.id} for shop ${shop.shop_domain}`);
        }
      } catch (error) {
        console.error(`Error syncing product ${product.id}:`, error.message);
        this.db.logImportHistory(
          shop.id,
          product.id,
          'sync',
          'failed',
          error.message
        );
      }
    }
  }

  // Full sync - more thorough update
  async fullSync() {
    console.log('Performing full synchronization...');
    await this.syncAllProducts();
    console.log('Full synchronization completed');
  }

  // Manual sync for a specific product
  async syncProduct(productId, shopId) {
    const product = this.db.getProductById(productId);
    const shop = this.db.getShopByDomain(shopId);

    if (!product || !shop) {
      return { success: false, error: 'Product or shop not found' };
    }

    if (!product.source_url) {
      return { success: false, error: 'No source URL available' };
    }

    try {
      const scrapedData = await this.scraper.scrapeProduct(product.source_url);
      
      if (!scrapedData.success) {
        return { success: false, error: scrapedData.error };
      }

      const updates = {
        price: scrapedData.data.price,
        inventory_quantity: scrapedData.data.inventory,
        last_synced_at: new Date().toISOString()
      };

      this.db.updateProduct(product.id, updates);

      // Update in Shopify
      if (product.shopify_product_id) {
        const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);
        await shopifyService.updateProduct(product.shopify_product_id, {
          variants: [{
            price: scrapedData.data.price,
            inventory_quantity: scrapedData.data.inventory
          }]
        });
      }

      this.db.logImportHistory(
        shop.id,
        product.id,
        'manual_sync',
        'success',
        'Manual sync completed'
      );

      return { success: true, data: scrapedData.data };
    } catch (error) {
      this.db.logImportHistory(
        shop.id,
        product.id,
        'manual_sync',
        'failed',
        error.message
      );
      return { success: false, error: error.message };
    }
  }
}

module.exports = SyncService;
