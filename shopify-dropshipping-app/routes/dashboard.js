const express = require('express');
const router = express.Router();
const ShopifyService = require('../services/ShopifyService');
const AliExpressScraperService = require('../services/AliExpressScraperService');

module.exports = function(db, authMiddleware) {
  const scraper = new AliExpressScraperService();

  // Dashboard home
  router.get('/', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    const shop = req.shop;
    const products = db.getProductsByShopId(shop.id);
    const importHistory = db.getImportHistory(shop.id, 10);
    const settings = db.getAllSettings(shop.id);

    const stats = {
      totalProducts: products.length,
      activeProducts: products.filter(p => p.status === 'active').length,
      draftProducts: products.filter(p => p.status === 'draft').length,
      recentImports: importHistory.filter(h => h.action === 'import').length
    };

    res.render('dashboard/index', {
      shop,
      products,
      importHistory,
      settings,
      stats
    });
  });

  // Import product from URL
  router.post('/import', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const { source_url, supplier_id } = req.body;
      const shop = req.shop;

      if (!source_url) {
        return res.status(400).json({ error: 'Source URL is required' });
      }

      // Scrape product data
      const scrapedData = await scraper.scrapeProduct(source_url);

      if (!scrapedData.success) {
        return res.status(400).json({ error: scrapedData.error });
      }

      const product = scrapedData.data;

      // Save to database
      const result = db.saveProduct({
        shop_id: shop.id,
        supplier_id: supplier_id || 1, // Default to AliExpress
        source_product_id: scraper.extractProductId(source_url) || Date.now().toString(),
        source_url: source_url,
        title: product.title,
        description: product.description,
        price: product.price,
        compare_price: product.price * 1.3, // 30% markup by default
        cost_per_item: product.price,
        inventory_quantity: product.inventory || 100,
        images: JSON.stringify(product.images || []),
        variants: JSON.stringify(product.variants || []),
        vendor: product.vendor || 'Dropshipping',
        product_type: 'General',
        status: 'draft'
      });

      // Log import history
      db.logImportHistory(
        shop.id,
        result.lastInsertRowid,
        'import',
        'success',
        `Imported from ${source_url}`
      );

      res.json({ 
        success: true, 
        productId: result.lastInsertRowid,
        product: {
          id: result.lastInsertRowid,
          ...product
        }
      });
    } catch (error) {
      console.error('Import error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get product details for editing
  router.get('/products/:id/edit', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    const shop = req.shop;
    const product = db.getProductById(req.params.id);

    if (!product || product.shop_id !== shop.id) {
      return res.status(404).send('Product not found');
    }

    const suppliers = db.getAllSuppliers();

    res.render('dashboard/edit-product', {
      shop,
      product,
      suppliers,
      images: product.images ? JSON.parse(product.images) : []
    });
  });

  // Update product
  router.post('/products/:id/update', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    try {
      const shop = req.shop;
      const product = db.getProductById(req.params.id);

      if (!product || product.shop_id !== shop.id) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const { title, description, price, compare_price, sku, tags, status } = req.body;

      const updates = {
        title,
        description,
        price: parseFloat(price),
        compare_price: compare_price ? parseFloat(compare_price) : null,
        sku: sku || null,
        tags: tags || null,
        status: status || 'draft'
      };

      db.updateProduct(product.id, updates);

      res.json({ success: true, message: 'Product updated successfully' });
    } catch (error) {
      console.error('Update error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Push product to Shopify
  router.post('/products/:id/push', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const product = db.getProductById(req.params.id);

      if (!product || product.shop_id !== shop.id) {
        return res.status(404).json({ error: 'Product not found' });
      }

      const shopifyService = new ShopifyService(shop.shop_domain, shop.access_token);

      // Prepare product for Shopify
      const shopifyProduct = {
        title: product.title,
        body_html: product.description,
        vendor: product.vendor,
        product_type: product.product_type,
        tags: product.tags,
        status: product.status,
        variants: [{
          price: product.price,
          compare_at_price: product.compare_price,
          sku: product.sku,
          barcode: product.barcode,
          inventory_quantity: product.inventory_quantity
        }],
        images: product.images ? JSON.parse(product.images).map(img => ({ src: img })) : []
      };

      // Create in Shopify
      const result = await shopifyService.createProduct(shopifyProduct);

      if (result.success) {
        // Update local record with Shopify product ID
        db.updateProduct(product.id, {
          shopify_product_id: result.data.id,
          status: 'active'
        });

        db.logImportHistory(
          shop.id,
          product.id,
          'push_to_shopify',
          'success',
          `Pushed to Shopify as product ${result.data.id}`
        );

        res.json({ success: true, shopifyProductId: result.data.id });
      } else {
        res.status(400).json({ error: result.error });
      }
    } catch (error) {
      console.error('Push error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Delete product
  router.delete('/products/:id', authMiddleware.checkAuth.bind(authMiddleware), (req, res) => {
    try {
      const shop = req.shop;
      const product = db.getProductById(req.params.id);

      if (!product || product.shop_id !== shop.id) {
        return res.status(404).json({ error: 'Product not found' });
      }

      db.deleteProduct(product.id);

      db.logImportHistory(
        shop.id,
        product.id,
        'delete',
        'success',
        'Product deleted'
      );

      res.json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Delete error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Sync product manually
  router.post('/products/:id/sync', authMiddleware.checkAuth.bind(authMiddleware), async (req, res) => {
    try {
      const shop = req.shop;
      const product = db.getProductById(req.params.id);

      if (!product || product.shop_id !== shop.id) {
        return res.status(404).json({ error: 'Product not found' });
      }

      if (!product.source_url) {
        return res.status(400).json({ error: 'No source URL available for sync' });
      }

      const scrapedData = await scraper.scrapeProduct(product.source_url);

      if (!scrapedData.success) {
        return res.status(400).json({ error: scrapedData.error });
      }

      const updates = {
        price: scrapedData.data.price,
        inventory_quantity: scrapedData.data.inventory,
        last_synced_at: new Date().toISOString()
      };

      db.updateProduct(product.id, updates);

      res.json({ 
        success: true, 
        message: 'Product synced successfully',
        data: scrapedData.data
      });
    } catch (error) {
      console.error('Sync error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
