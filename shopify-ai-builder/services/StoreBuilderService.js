const Store = require('../models/Store');
const Product = require('../models/Product');
const BuildLog = require('../models/BuildLog');
const AIService = require('./AIService');
const ShopifyService = require('./ShopifyService');

class StoreBuilderService {
  constructor() {
    this.buildingStores = new Map(); // Track active builds
  }

  async startBuild(storeId, niche) {
    if (this.buildingStores.has(storeId)) {
      throw new Error('Build already in progress for this store');
    }

    this.buildingStores.set(storeId, { status: 'starting', progress: 0 });
    
    try {
      const store = Store.getById(storeId);
      if (!store) {
        throw new Error('Store not found');
      }

      const shopifyService = new ShopifyService(store.access_token, store.shopify_domain);

      // Step 1: Generate store info (10%)
      await this.updateProgress(storeId, 10, 'Generating store identity...');
      const storeInfo = await AIService.generateStoreInfo(niche);
      BuildLog.create(storeId, 'generate_store_info', 'success', 'Store name and slogan generated');
      
      Store.updateStoreInfo(
        storeId,
        storeInfo.storeName,
        storeInfo.slogan,
        storeInfo.description,
        null
      );

      // Step 2: Generate products (30%)
      await this.updateProgress(storeId, 30, 'Generating products with AI...');
      const products = await AIService.generateProducts(niche, 35);
      BuildLog.create(storeId, 'generate_products', 'success', `${products.length} products generated`);

      // Save products to database
      for (const product of products) {
        Product.create(storeId, {
          ...product,
          tags: Array.isArray(product.tags) ? product.tags.join(', ') : product.tags
        });
      }

      // Step 3: Select and apply theme (50%)
      await this.updateProgress(storeId, 50, 'Selecting and applying theme...');
      const themes = await shopifyService.getThemes();
      const freeTheme = themes.find(t => t.role === 'free') || themes[0];
      
      if (freeTheme) {
        await shopifyService.applyTheme(freeTheme.id);
        Store.updateStoreInfo(storeId, storeInfo.storeName, storeInfo.slogan, storeInfo.description, freeTheme.id);
        BuildLog.create(storeId, 'apply_theme', 'success', `Applied theme: ${freeTheme.name}`);
      }

      // Step 4: Sync products to Shopify (70%)
      await this.updateProgress(storeId, 70, 'Syncing products to Shopify...');
      const dbProducts = Product.getByStoreId(storeId);
      
      let syncedCount = 0;
      let errorCount = 0;
      
      for (const product of dbProducts) {
        try {
          const shopifyProduct = await shopifyService.createProduct({
            title: product.title,
            description: product.description,
            vendor: product.vendor,
            productType: product.product_type,
            tags: product.tags,
            price: product.price,
            comparePrice: product.compare_price,
            sku: product.sku,
            inventoryQuantity: product.inventory_quantity,
            imageUrl: product.image_url
          });
          
          Product.updateShopifyStatus(product.id, shopifyProduct.id, 'synced');
          syncedCount++;
          
          // Rate limiting
          if (syncedCount % 2 === 0) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        } catch (error) {
          console.error(`Error syncing product ${product.id}:`, error.message);
          errorCount++;
          Product.updateShopifyStatus(product.id, null, 'failed');
        }
      }
      
      BuildLog.create(storeId, 'sync_products', 'completed', `${syncedCount} synced, ${errorCount} failed`);

      // Step 5: Create collections (85%)
      await this.updateProgress(storeId, 85, 'Creating collections...');
      const collections = await AIService.generateCollections(niche, products);
      
      for (const collection of collections) {
        try {
          const shopifyCollection = await shopifyService.createCollection(collection);
          BuildLog.create(storeId, 'create_collection', 'success', `Created collection: ${collection.title}`);
        } catch (error) {
          console.error('Error creating collection:', error.message);
        }
      }

      // Step 6: Create policy pages (95%)
      await this.updateProgress(storeId, 95, 'Creating policy pages...');
      const policies = await AIService.generatePolicies(storeInfo.storeName, niche);
      
      if (policies) {
        await shopifyService.createPolicyPages(policies);
        BuildLog.create(storeId, 'create_policies', 'success', 'Policy pages created');
      }

      // Complete (100%)
      await this.updateProgress(storeId, 100, 'completed');
      BuildLog.create(storeId, 'build_complete', 'success', 'Store build completed successfully');

      return { success: true, store: Store.getById(storeId) };
    } catch (error) {
      console.error('Build error:', error.message);
      BuildLog.create(storeId, 'build_error', 'failed', error.message);
      Store.updateProgress(storeId, 0, 'failed');
      throw error;
    } finally {
      this.buildingStores.delete(storeId);
    }
  }

  async updateProgress(storeId, progress, status) {
    Store.updateProgress(storeId, progress, status === 'completed' ? 'completed' : 'building');
    this.buildingStores.set(storeId, { status, progress });
  }

  getBuildStatus(storeId) {
    const store = Store.getById(storeId);
    const buildStatus = this.buildingStores.get(storeId);
    const logs = BuildLog.getByStoreId(storeId);
    const products = Product.getByStoreId(storeId);
    
    return {
      store,
      buildStatus: buildStatus || { status: store?.status || 'pending', progress: store?.progress || 0 },
      logs: logs.slice(0, 20),
      productCount: products.length,
      syncedCount: products.filter(p => p.shopify_sync_status === 'synced').length
    };
  }

  isBuilding(storeId) {
    return this.buildingStores.has(storeId);
  }
}

module.exports = new StoreBuilderService();
